def find(doc, tag, class_name, attrib=None):
    """Find element by tag and class, optionally return attribute value"""
    try:
        if attrib:
            elements = doc.xpath(f".//{tag}[contains(@class, '{class_name}')]/@{attrib}")
            return elements[0] if elements else ''
        else:
            elements = doc.xpath(f".//{tag}[contains(@class, '{class_name}')]")
            return elements[0].text_content().strip() if elements else ''
    except (IndexError, AttributeError):
        return ''