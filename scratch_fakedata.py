import json
import os
from pathlib import Path

DATA_DIR = Path(r"c:\Users\Khrystyna\Desktop\CodeCon\vibekodery\tests\fakedata")

def load(filename):
    with open(DATA_DIR / filename, 'r', encoding='utf-8') as f:
        return json.load(f)

def save(filename, data):
    with open(DATA_DIR / filename, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

# Add dungeons
dungeons = load("dungeons.json")
new_dungeons = [
    {
        "world": "History",
        "biome": "Ancient Empires",
        "name": "Roman Colosseum",
        "description": "Gladiatorial arena of facts where the rise and fall of Rome are debated."
    },
    {
        "world": "English",
        "biome": "Grammar Groves",
        "name": "The Syntax Swamp",
        "description": "A dense swamp where dangling modifiers and run-on sentences lurk."
    }
]
dungeons.extend(new_dungeons)
save("dungeons.json", dungeons)

# Add quests
quests = load("quests.json")
new_quests = [
    {
        "world": "History",
        "biome": "Ancient Empires",
        "dungeon": "Roman Colosseum",
        "name": "The Punic Wars",
        "description": "Battle through questions about Rome vs Carthage.",
        "difficulty": 3,
        "enemies": 3
    },
    {
        "world": "History",
        "biome": "Ancient Empires",
        "dungeon": "Roman Colosseum",
        "name": "Julius Caesar's Fall",
        "description": "Navigate the political treacherous waters of late Republic Rome.",
        "difficulty": 4,
        "enemies": 3
    },
    {
        "world": "English",
        "biome": "Grammar Groves",
        "dungeon": "The Syntax Swamp",
        "name": "Punctuation Perils",
        "description": "Fix comma splices and misplaced apostrophes.",
        "difficulty": 2,
        "enemies": 3
    }
]
quests.extend(new_quests)
save("quests.json", quests)

# Add tasks
tasks = load("tasks.json")
new_tasks = [
    {
        "quest": "The Punic Wars",
        "question": "Who was the Carthaginian general who crossed the Alps with elephants?",
        "answer": "Hannibal",
        "options": ["Hannibal", "Scipio Africanus", "Hasdrubal", "Hamilcar"]
    },
    {
        "quest": "The Punic Wars",
        "question": "Which battle resulted in the worst defeat of Roman forces during the Second Punic War?",
        "answer": "Battle of Cannae",
        "options": ["Battle of Cannae", "Battle of Zama", "Battle of Trebia", "Battle of Lake Trasimene"]
    },
    {
        "quest": "The Punic Wars",
        "question": "What Roman senator famously ended his speeches with 'Carthago delenda est' (Carthage must be destroyed)?",
        "answer": "Cato the Elder",
        "options": ["Cato the Elder", "Cicero", "Julius Caesar", "Scipio"]
    },
    {
        "quest": "Julius Caesar's Fall",
        "question": "On what date was Julius Caesar assassinated?",
        "answer": "March 15, 44 BC",
        "options": ["March 15, 44 BC", "April 21, 753 BC", "August 9, 48 BC", "March 1, 45 BC"]
    },
    {
        "quest": "Julius Caesar's Fall",
        "question": "Which two men were the main conspirators against Caesar?",
        "answer": "Brutus and Cassius",
        "options": ["Brutus and Cassius", "Antony and Cleopatra", "Octavian and Agrippa", "Pompey and Crassus"]
    },
    {
        "quest": "Julius Caesar's Fall",
        "question": "What title was Caesar granted shortly before his death, which alarmed his enemies?",
        "answer": "Dictator perpetuo",
        "options": ["Dictator perpetuo", "Pontifex Maximus", "Imperator", "Princeps"]
    },
    {
        "quest": "Punctuation Perils",
        "question": "Identify the error: 'I love cooking my family and my pets.'",
        "answer": "Missing commas",
        "options": ["Missing commas", "Dangling modifier", "Run-on sentence", "No error"]
    },
    {
        "quest": "Punctuation Perils",
        "question": "Which of these is a correct use of a semicolon?",
        "answer": "I have a big test tomorrow; I can't go out tonight.",
        "options": ["I have a big test tomorrow; I can't go out tonight.", "Because I have a test; I can't go out.", "I have a test; tomorrow.", "I like apples; bananas; and oranges."]
    },
    {
        "quest": "Punctuation Perils",
        "question": "Identify the comma splice.",
        "answer": "The sun is high, put on some sunblock.",
        "options": ["The sun is high, put on some sunblock.", "The sun is high; put on some sunblock.", "Because the sun is high, put on some sunblock.", "The sun is high, so put on some sunblock."]
    }
]
tasks.extend(new_tasks)
save("tasks.json", tasks)

print("Data generation done!")
