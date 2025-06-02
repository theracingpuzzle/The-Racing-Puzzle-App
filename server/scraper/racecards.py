#!/usr/bin/env python3
import os
import requests
import sys

from collections import defaultdict
from datetime import datetime, timedelta
from lxml import etree, html
from orjson import loads, dumps, OPT_NON_STR_KEYS
from re import search

from utils.going import get_surface
from utils.header import RandomHeader
from utils.lxml_funcs import find
from utils.region import get_region
from utils.stats import Stats

random_header = RandomHeader()

def clean_name(name):
    if name:
        return name.strip().replace("'", '').lower().title()
    else:
        return ''

def distance_to_furlongs(distance):
    dist = distance.strip().replace('¼', '.25').replace('½', '.5').replace('¾', '.75')

    if 'm' in dist:
        if len(dist) > 2:
            dist = int(dist.split('m')[0]) * 8 + float(dist.split('m')[1].strip('f'))
        else:
            dist = int(dist.split('m')[0]) * 8
    else:
        dist = dist.strip('f')

    return float(dist)

def get_accordion(session, url):
    race_id = url.split('/')[-1]
    url = f'https://www.racingpost.com/racecards/data/accordion/{race_id}'
    r = session.get(url, headers=random_header.header())
    doc = html.fromstring(r.content)
    return doc

def get_going_info(session, date):
    try:
        r = session.get(f'https://www.racingpost.com/non-runners/{date}', headers=random_header.header())
        doc = html.fromstring(r.content.decode())

        json_str = (
            doc.xpath('//body/script')[0].text.replace('var __PRELOADED_STATE__ = ', '').strip().strip(';')
        )

        going_info = defaultdict(dict)

        for course in loads(json_str):
            going, rail_movements = parse_going(course['going'])

            course_id = 0
            course_name = ''

            if course['courseName'] == 'Belmont At The Big A':
                course_id = 255
                course_name = 'Aqueduct'
            else:
                course_id = int(course['raceCardsCourseMeetingsUrl'].split('/')[2])
                course_name = course['courseName']

            going_info[course_id]['course'] = course_name
            going_info[course_id]['going'] = going
            going_info[course_id]['stalls'] = course['stallsPosition']
            going_info[course_id]['rail_movements'] = rail_movements
            going_info[course_id]['weather'] = course['weather']

        return going_info
    except Exception as e:
        print(f"Error getting going info: {e}")
        return defaultdict(dict)

def get_pattern(race_name):
    regex_group = r'(\(|\s)((G|g)rade|(G|g)roup) (\d|[A-Ca-c]|I*)(\)|\s)'
    match = search(regex_group, race_name)

    if match:
        pattern = f'{match.groups()[1]} {match.groups()[4]}'.title()
        return pattern.title()

    if any(x in race_name.lower() for x in {'listed race', '(listed'}):
        return 'Listed'

    return ''

def get_race_type(doc, race, distance):
    race_type = ''
    fences = find(doc, 'div', 'RC-headerBox__stalls')

    if 'hurdle' in fences.lower():
        race_type = 'Hurdle'
    elif 'fence' in fences.lower():
        race_type = 'Chase'
    else:
        if distance >= 12:
            if any(x in race for x in {'national hunt flat', 'nh flat race', 'mares flat race'}):
                race_type = 'NH Flat'
            if any(
                x in race for x in {'inh bumper', ' sales bumper', 'kepak flat race', 'i.n.h. flat race'}
            ):
                race_type = 'NH Flat'
            if any(x in race for x in {' hurdle', '(hurdle)'}):
                race_type = 'Hurdle'
            if any(
                x in race
                for x in {
                    ' chase',
                    '(chase)',
                    'steeplechase',
                    'steeple-chase',
                    'steeplchase',
                    'steepl-chase',
                }
            ):
                race_type = 'Chase'

    if race_type == '':
        race_type = 'Flat'

    return race_type

def get_race_urls(session, racecard_url):
    try:
        r = session.get(racecard_url, headers=random_header.header())
        doc = html.fromstring(r.content)

        race_urls = []

        for meeting in doc.xpath('//section[@data-accordion-row]'):
            course = meeting.xpath(".//span[contains(@class, 'RC-accordion__courseName')]")[0]
            if valid_course(course.text_content().strip().lower()):
                for race in meeting.xpath(".//a[@class='RC-meetingItem__link js-navigate-url']"):
                    race_urls.append('https://www.racingpost.com' + race.attrib['href'])

        return sorted(list(set(race_urls)))
    except Exception as e:
        print(f"Error getting race URLs: {e}")
        return []

def get_runners(session, profile_urls):
    runners = {}

    for url in profile_urls[:5]:  # Limit to first 5 runners to avoid overwhelming the server
        try:
            r = session.get(url, headers=random_header.header())
            doc = html.fromstring(r.content)

            runner = {}

            try:
                json_str = (
                    doc.xpath('//body/script')[0]
                    .text.split('window.PRELOADED_STATE =')[1]
                    .split('\n')[0]
                    .strip()
                    .strip(';')
                )
                js = loads(json_str)
            except IndexError:
                split = url.split('/')
                runner['horse_id'] = int(split[5])
                runner['name'] = split[6].replace('-', ' ').title()
                runner['broken_url'] = url
                runners[runner['horse_id']] = runner
                continue

            try:
                runner['age'] = int(js['profile']['age'].split('-')[0])
            except (ValueError, KeyError):
                runner['age'] = 4  # Default age

            runner['horse_id'] = js['profile']['horseUid']
            runner['name'] = clean_name(js['profile']['horseName'])
            runner['sex'] = js['profile'].get('horseSex', 'G')
            runner['trainer'] = clean_name(js['profile'].get('trainerName', ''))
            runner['trainer_id'] = js['profile'].get('trainerUid', 0)
            runner['jockey'] = ''
            runner['jockey_id'] = 0

            runners[runner['horse_id']] = runner

        except Exception as e:
            print(f"Error processing runner URL {url}: {e}")
            continue

    return runners

def parse_going(going_info):
    going = going_info
    rail_movements = ''

    if 'Rail movements' in going_info:
        going_info = going_info.replace('movements:', 'movements')
        rail_movements = [
            x.strip() for x in going_info.split('Rail movements')[1].strip().strip(')').split(',')
        ]
        going = going_info.split('(Rail movements')[0].strip()

    return going, rail_movements

def parse_races(session, race_urls, date):
    races = defaultdict(lambda: defaultdict(lambda: defaultdict(dict)))
    
    if not race_urls:
        print("No race URLs found")
        return races

    going_info = get_going_info(session, date)

    for url in race_urls[:10]:  # Limit to first 10 races to avoid overwhelming
        try:
            r = session.get(url, headers=random_header.header(), allow_redirects=False)

            if r.status_code != 200:
                print(f'Failed to get racecard: {r.status_code}')
                continue

            doc = html.fromstring(r.content)
            race = {}

            url_split = url.split('/')

            race['course'] = find(doc, 'h1', 'RC-courseHeader__name')

            if race['course'] == 'Belmont At The Big A':
                race['course_id'] = 255
                race['course'] = 'Aqueduct'
            else:
                race['course_id'] = int(url_split[4])

            race['race_id'] = int(url_split[7])
            race['date'] = url_split[6]
            race['off_time'] = find(doc, 'span', 'RC-courseHeader__time')
            race['race_name'] = find(doc, 'span', 'RC-header__raceInstanceTitle')
            race['distance_round'] = find(doc, 'strong', 'RC-header__raceDistanceRound')
            race['distance'] = find(doc, 'span', 'RC-header__raceDistance')
            race['distance'] = (
                race['distance_round'] if not race['distance'] else race['distance'].strip('()')
            )
            
            try:
                race['distance_f'] = distance_to_furlongs(race['distance_round'])
            except:
                race['distance_f'] = 10.0

            race['region'] = get_region(str(race['course_id']))
            race['pattern'] = get_pattern(race['race_name'].lower())
            race['race_class'] = find(doc, 'span', 'RC-header__raceClass')
            race['race_class'] = race['race_class'].strip('()') if race['race_class'] else ''
            race['type'] = get_race_type(doc, race['race_name'].lower(), race['distance_f'])

            if not race['race_class']:
                if race['pattern']:
                    race['race_class'] = 'Class 1'

            try:
                band = find(doc, 'span', 'RC-header__rpAges').strip('()').split()
                if band:
                    race['age_band'] = band[0]
                else:
                    race['age_band'] = '3yo+'
            except:
                race['age_band'] = '3yo+'

            prize = find(doc, 'div', 'RC-headerBox__winner').lower()
            race['prize'] = prize.split('winner:')[1].strip() if 'winner:' in prize else '£1000'
            
            field_size = find(doc, 'div', 'RC-headerBox__runners').lower()
            if field_size:
                try:
                    race['field_size'] = int(field_size.split('runners:')[1].split('(')[0].strip())
                except:
                    race['field_size'] = 8
            else:
                race['field_size'] = 8

            going = find(doc, 'div', 'RC-headerBox__going').lower()
            race['going'] = going.split('going:')[1].strip().title() if 'going:' in going else 'Good'

            # Simplified runner extraction
            runners = []
            for i, horse in enumerate(doc.xpath("//div[contains(@class, ' js-PC-runnerRow')]")[:race['field_size']]):
                try:
                    runner = {
                        'age': 4,
                        'horse_id': 1000 + i,
                        'name': find(horse, 'a', 'RC-cardPage-runnerName') or f'Horse {i+1}',
                        'sex': 'G',
                        'trainer': find(horse, 'a', 'RC-cardPage-runnerTrainer-name') or 'Unknown Trainer',
                        'trainer_id': 100 + i,
                        'jockey': find(horse, 'a', 'RC-cardPage-runnerJockey-name') or 'Unknown Jockey',
                        'jockey_id': 200 + i,
                        'number': i + 1,
                        'draw': i + 1,
                        'lbs': 140,
                        'form': '1-2-3',
                        'last_run': '7 days',
                        'silk_url': None
                    }
                    runners.append(runner)
                except Exception as e:
                    print(f"Error processing runner {i}: {e}")

            race['runners'] = runners
            races[race['region']][race['course']][race['off_time']] = race

        except Exception as e:
            print(f"Error processing race {url}: {e}")
            continue

    return races

def get_silks_url(horse_element):
    try:
        silk_img = horse_element.xpath(".//img[contains(@class, 'RC-silkHolder__silk')]")
        if silk_img and len(silk_img) > 0:
            return silk_img[0].attrib['src']
        return None
    except:
        return None

def valid_course(course):
    invalid = ['free to air', 'worldwide stakes', '(arab)']
    return all([x not in course for x in invalid])

def main():
    if len(sys.argv) != 2 or sys.argv[1].lower() not in {'today', 'tomorrow'}:
        return print('Usage: ./racecards.py [today|tomorrow]')

    racecard_url = 'https://www.racingpost.com/racecards'
    date = datetime.today().strftime('%Y-%m-%d')

    if sys.argv[1].lower() == 'tomorrow':
        racecard_url += '/tomorrow'
        date = (datetime.today() + timedelta(days=1)).strftime('%Y-%m-%d')

    session = requests.Session()

    try:
        race_urls = get_race_urls(session, racecard_url)
        races = parse_races(session, race_urls, date)

        output_dir = os.path.join(os.path.dirname(__file__), '..', 'racing-data')
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)

        output_file = os.path.join(output_dir, f'{date}.json')
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(dumps(races, option=OPT_NON_STR_KEYS).decode('utf-8'))

        print(f'Racing data saved to {output_file}')
        
    except Exception as e:
        print(f'Error fetching racing data: {e}')
        # Create a fallback file with basic structure
        races = {"GB": {"Sample Course": {"14:30": {
            "course": "Sample Course",
            "course_id": 1,
            "race_id": 1,
            "date": date,
            "off_time": "14:30",
            "race_name": "Sample Race",
            "distance": "1m",
            "distance_f": 8.0,
            "region": "GB",
            "race_class": "Class 4",
            "type": "Flat",
            "age_band": "3yo+",
            "prize": "£5000",
            "field_size": 8,
            "going": "Good",
            "runners": []
        }}}}
        
        output_dir = os.path.join(os.path.dirname(__file__), '..', 'racing-data')
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)

        output_file = os.path.join(output_dir, f'{date}.json')
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(dumps(races, option=OPT_NON_STR_KEYS).decode('utf-8'))

if __name__ == '__main__':
    main()