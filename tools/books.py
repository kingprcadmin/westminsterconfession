# canonical book list: (name, display abbr, aliases)
BOOKS = [
("Genesis","Gen.",["GEN"]),("Exodus","Exod.",["EXO","EX"]),("Leviticus","Lev.",["LEV"]),("Numbers","Num.",["NUM"]),
("Deuteronomy","Deut.",["DEU","DT"]),("Joshua","Josh.",["JOS"]),("Judges","Judg.",["JDG","JUG"]),("Ruth","Ruth",["RUT"]),
("1 Samuel","1 Sam.",["1SA"]),("2 Samuel","2 Sam.",["2SA"]),("1 Kings","1 Kings",["1KI","1KG"]),("2 Kings","2 Kings",["2KI","2KG"]),
("1 Chronicles","1 Chron.",["1CH"]),("2 Chronicles","2 Chron.",["2CH"]),("Ezra","Ezra",["EZR"]),("Nehemiah","Neh.",["NEH"]),
("Esther","Esth.",["EST"]),("Job","Job",["JOB"]),("Psalm","Ps.",["PSA","PS","Psalms"]),("Proverbs","Prov.",["PRO","PRV"]),
("Ecclesiastes","Eccl.",["ECC"]),("Song of Solomon","Song",["SON","SOS","SNG","Song of Songs","Canticles"]),("Isaiah","Isa.",["ISA"]),
("Jeremiah","Jer.",["JER"]),("Lamentations","Lam.",["LAM"]),("Ezekiel","Ezek.",["EZE","EZK"]),("Daniel","Dan.",["DAN"]),
("Hosea","Hos.",["HOS"]),("Joel","Joel",["JOE","JOL"]),("Amos","Amos",["AMO"]),("Obadiah","Obad.",["OBA"]),("Jonah","Jonah",["JON"]),
("Micah","Mic.",["MIC"]),("Nahum","Nah.",["NAH"]),("Habakkuk","Hab.",["HAB"]),("Zephaniah","Zeph.",["ZEP"]),("Haggai","Hag.",["HAG"]),
("Zechariah","Zech.",["ZEC"]),("Malachi","Mal.",["MAL"]),
("Matthew","Matt.",["MAT"]),("Mark","Mark",["MAR","MRK"]),("Luke","Luke",["LUK"]),("John","John",["JOH","JHN"]),("Acts","Acts",["ACT"]),
("Romans","Rom.",["ROM"]),("1 Corinthians","1 Cor.",["1CO"]),("2 Corinthians","2 Cor.",["2CO"]),("Galatians","Gal.",["GAL"]),
("Ephesians","Eph.",["EPH"]),("Philippians","Phil.",["PHI","PHP"]),("Colossians","Col.",["COL"]),("1 Thessalonians","1 Thess.",["1TH"]),
("2 Thessalonians","2 Thess.",["2TH"]),("1 Timothy","1 Tim.",["1TI"]),("2 Timothy","2 Tim.",["2TI"]),("Titus","Titus",["TIT"]),
("Philemon","Philem.",["PHM","PHL"]),("Hebrews","Heb.",["HEB"]),("James","James",["JAM","JAS"]),("1 Peter","1 Pet.",["1PE"]),
("2 Peter","2 Pet.",["2PE"]),("1 John","1 John",["1JO","1JN"]),("2 John","2 John",["2JO","2JN"]),("3 John","3 John",["3JO","3JN"]),
("Jude","Jude",["JUD"]),("Revelation","Rev.",["REV"]),
]
ALIAS = {}
for name, ab, al in BOOKS:
    ALIAS[name.upper().replace(' ','')] = (name, ab)
    for a in al: ALIAS[a.upper().replace(' ','')] = (name, ab)
SINGLE_CHAPTER = {"Obadiah","Philemon","2 John","3 John","Jude"}
def lookup(s):
    return ALIAS.get(s.upper().replace(' ','').replace('.',''))
