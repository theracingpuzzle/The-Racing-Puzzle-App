class Stats:
    def __init__(self, accordion_doc):
        self.horses = {}
        self.jockeys = {}
        self.trainers = {}
        
        # Parse stats from accordion document if needed
        # For now, return empty stats to avoid scraping issues
        
    def get_horse_stats(self, horse_name):
        return self.horses.get(horse_name, {
            'course': {},
            'distance': {},
            'going': {}
        })
        
    def get_jockey_stats(self, jockey_name):
        return self.jockeys.get(jockey_name, {})
        
    def get_trainer_stats(self, trainer_name):
        return self.trainers.get(trainer_name, {})