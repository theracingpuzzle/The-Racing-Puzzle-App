def get_surface(going):
    """Determine race surface from going description"""
    if not going:
        return 'Turf'
    
    going_lower = going.lower()
    
    if any(word in going_lower for word in ['polytrack', 'fibresand', 'tapeta', 'dirt', 'synthetic']):
        return 'All Weather'
    
    return 'Turf'