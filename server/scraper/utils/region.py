def get_region(course_id):
    """Get region code based on course ID"""
    # UK courses typically have IDs in certain ranges
    course_id = int(course_id)
    
    if course_id < 1000:
        return 'GB'  # Great Britain
    elif course_id >= 1000 and course_id < 2000:
        return 'IRE'  # Ireland
    else:
        return 'INT'  # International