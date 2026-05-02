#!/usr/bin/env python3
"""
fakedata.py — Seeds the vibekodery database via the REST API.

Strategy:
  - Users, worlds, theories, biomes, dungeons, quests → via HTTP API
  - Tasks → direct Postgres INSERT (no task-creation endpoint exists)

JSON seed files live alongside this script in the same directory.
"""

import json
import os
import sys
import time
from pathlib import Path

import psycopg2
import requests

# ─── Config ───────────────────────────────────────────────────────────────────

BASE_URL = os.getenv("API_BASE_URL", "http://backend:8080")

PG_DSN = "host={host} port={port} dbname={db} user={user} password={password}".format(
    host=os.getenv("POSTGRES_HOST", "postgres"),
    port=os.getenv("POSTGRES_PORT", "5432"),
    db=os.getenv("POSTGRES_DB", "TestDB"),
    user=os.getenv("POSTGRES_USER", "TestUser"),
    password=os.getenv("POSTGRES_PASSWORD", "Secret"),
)

DATA_DIR = Path(__file__).parent

# ─── Helpers ──────────────────────────────────────────────────────────────────

def load(filename: str) -> list:
    with open(DATA_DIR / filename) as f:
        return json.load(f)


def post(path: str, body: dict, token: str = None) -> dict:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    resp = requests.post(f"{BASE_URL}{path}", json=body, headers=headers, timeout=10)
    if not resp.ok:
        print(f"  ✗ POST {path} → {resp.status_code}: {resp.text.strip()}")
        sys.exit(1)
    if resp.status_code == 204:
        return {}
    return resp.json()


def get(path: str, token: str) -> dict:
    headers = {"Authorization": f"Bearer {token}"}
    resp = requests.get(f"{BASE_URL}{path}", headers=headers, timeout=10)
    if not resp.ok:
        print(f"  ✗ GET {path} → {resp.status_code}: {resp.text.strip()}")
        sys.exit(1)
    return resp.json()


def wait_for_backend(retries: int = 15, delay: float = 2.0):
    print(f"⏳ Waiting for backend at {BASE_URL} ...")
    for i in range(retries):
        try:
            requests.get(f"{BASE_URL}/api/user", timeout=3)
            print("  ✓ Backend is up\n")
            return
        except requests.exceptions.ConnectionError:
            time.sleep(delay)
    print("  ✗ Backend did not become ready in time. Exiting.")
    sys.exit(1)


def section(title: str):
    print(f"\n{'─' * 50}")
    print(f"  {title}")
    print(f"{'─' * 50}")

# ─── Seed logic ───────────────────────────────────────────────────────────────

def wipe_all_data():
    """Truncates all tables so fakedata is fully idempotent. Safe on a fresh DB."""
    conn = psycopg2.connect(PG_DSN)
    cur = conn.cursor()
    try:
        print(f"  ⌛ Wiping data in {PG_DSN.split('dbname=')[1].split(' ')[0]}...")
        cur.execute("""
            DO $$ BEGIN
                TRUNCATE tasks, quests, dungeons, biomes, theories, worlds, users
                    RESTART IDENTITY CASCADE;
            EXCEPTION WHEN undefined_table THEN
                RAISE NOTICE 'Tables not found — migrations may not have run yet';
            END $$;
        """)
        conn.commit()
        print("  ✓ Wiped existing data")
    except Exception as exc:
        conn.rollback()
        print(f"  ✗ Wipe failed: {exc}")
        sys.exit(1)
    finally:
        cur.close()
        conn.close()


def seed_users(users_data: list) -> dict[str, str]:
    """Registers all users fresh, returns {username: token}."""
    section("Users")
    tokens: dict[str, str] = {}
    for u in users_data:
        r = requests.post(
            f"{BASE_URL}/api/auth/register",
            json={"username": u["username"], "email": u["email"], "password": u["password"]},
            headers={"Content-Type": "application/json"},
            timeout=10,
        )
        if r.status_code == 409:
            print(f"  ℹ User already exists: {u['username']}")
        elif not r.ok:
            print(f"  ✗ Register failed for {u['username']}: {r.status_code} {r.text}")
            sys.exit(1)
        else:
            print(f"  ✓ Registered  : {u['username']}")

        resp = post("/api/auth/login", {"username": u["username"], "password": u["password"]})
        tokens[u["username"]] = resp["token"]
        print(f"  ✓ Logged in   : {u['username']}")

    return tokens


def seed_worlds(worlds_data: list, tokens: dict[str, str]) -> dict[str, str]:
    """Creates worlds, returns {world_name: world_id}."""
    section("Worlds")
    world_ids: dict[str, str] = {}
    for w in worlds_data:
        owner = w["owner"]
        token = tokens[owner]
        resp = post(
            "/api/worlds",
            {"name": w["name"], "description": w["description"], "tags": w.get("tags", [])},
            token=token,
        )
        world_ids[w["name"]] = resp["id"]
        print(f"  ✓ World  : {w['name']}  (id={resp['id'][:8]}…)")
    return world_ids


def seed_theories(theories_data: list, tokens: dict[str, str], world_ids: dict[str, str],
                  worlds_data: list):
    section("Theories")
    # Map world name → owner token
    owner_by_world = {w["name"]: tokens[w["owner"]] for w in worlds_data}
    for t in theories_data:
        wid = world_ids[t["world"]]
        token = owner_by_world[t["world"]]
        resp = post(
            f"/api/{wid}/theory",
            {"name": t["name"], "description": t["description"], "theory": t["theory"]},
            token=token,
        )
        print(f"  ✓ Theory : {t['name']}  (world={t['world']})")


def seed_biomes(biomes_data: list, tokens: dict[str, str], world_ids: dict[str, str],
                worlds_data: list) -> dict[str, str]:
    """Creates biomes, returns {biome_name: biome_id}."""
    section("Biomes")
    owner_by_world = {w["name"]: tokens[w["owner"]] for w in worlds_data}
    biome_ids: dict[str, str] = {}
    for b in biomes_data:
        wid = world_ids[b["world"]]
        token = owner_by_world[b["world"]]
        resp = post(
            f"/api/{wid}/biomes",
            {"name": b["name"], "description": b["description"]},
            token=token,
        )
        biome_ids[b["name"]] = resp["id"]
        print(f"  ✓ Biome  : {b['name']}  (world={b['world']}, id={resp['id'][:8]}…)")
    return biome_ids


def seed_dungeons(dungeons_data: list, tokens: dict[str, str], world_ids: dict[str, str],
                  biome_ids: dict[str, str], worlds_data: list) -> dict[str, str]:
    """Creates dungeons, returns {dungeon_name: dungeon_id}."""
    section("Dungeons")
    owner_by_world = {w["name"]: tokens[w["owner"]] for w in worlds_data}
    dungeon_ids: dict[str, str] = {}
    for d in dungeons_data:
        wid = world_ids[d["world"]]
        bid = biome_ids[d["biome"]]
        token = owner_by_world[d["world"]]
        resp = post(
            f"/api/{wid}/{bid}/dungeons",
            {"name": d["name"], "description": d["description"]},
            token=token,
        )
        dungeon_ids[d["name"]] = resp["id"]
        print(f"  ✓ Dungeon: {d['name']}  (biome={d['biome']}, id={resp['id'][:8]}…)")
    return dungeon_ids


def seed_quests(quests_data: list, tokens: dict[str, str], world_ids: dict[str, str],
                biome_ids: dict[str, str], dungeon_ids: dict[str, str],
                worlds_data: list) -> dict[str, str]:
    """Creates quests, returns {quest_name: quest_id}."""
    section("Quests")
    owner_by_world = {w["name"]: tokens[w["owner"]] for w in worlds_data}
    quest_ids: dict[str, str] = {}
    for q in quests_data:
        wid = world_ids[q["world"]]
        bid = biome_ids[q["biome"]]
        did = dungeon_ids[q["dungeon"]]
        token = owner_by_world[q["world"]]
        resp = post(
            f"/api/{wid}/{bid}/{did}/quests",
            {
                "name": q["name"],
                "description": q["description"],
                "difficulty": q["difficulty"],
                "enemies": q["enemies"],
            },
            token=token,
        )
        quest_ids[q["name"]] = resp["id"]
        print(f"  ✓ Quest  : {q['name']}  (dungeon={q['dungeon']}, id={resp['id'][:8]}…)")
    return quest_ids


def seed_tasks(tasks_data: list, quest_ids: dict[str, str]):
    """Inserts tasks directly into Postgres (no API endpoint for task creation)."""
    section("Tasks (direct DB insert)")
    conn = psycopg2.connect(PG_DSN)
    cur = conn.cursor()

    try:
        for t in tasks_data:
            qid = quest_ids[t["quest"]]
            options = t.get("options", [])
            cur.execute(
                """
                INSERT INTO tasks (quest_id, question, answer, options)
                VALUES (%s, %s, %s, %s)
                """,
                (qid, t["question"], t["answer"], options),
            )
            print(f"  ✓ Task   : \"{t['question'][:55]}…\"  (quest={t['quest']})")
        conn.commit()
    except KeyError as exc:
        conn.rollback()
        print(f"  ✗ Error: Task refers to non-existent quest '{exc.args[0]}'. Check tasks.json vs quests.json.")
        sys.exit(1)
    except Exception as exc:
        conn.rollback()
        print(f"  ✗ DB error: {exc}")
        sys.exit(1)
    finally:
        cur.close()
        conn.close()
def subscribe_everyone(tokens: dict[str, str], world_ids: dict[str, str]):
    section("Subscriptions")
    for username, token in tokens.items():
        for world_name, world_id in world_ids.items():
            post(f"/api/{world_id}/subscribe", {}, token=token)
            print(f"  ✓ User {username} subscribed to {world_name}")


# ─── Main ─────────────────────────────────────────────────────────────────────

def main():
    print("\n╔══════════════════════════════════════════════╗")
    print("║        vibekodery — Fake Data Seeder         ║")
    print("╚══════════════════════════════════════════════╝")

    wait_for_backend()

    users_data    = load("users.json")
    worlds_data   = load("worlds.json")
    theories_data = load("theories.json")
    biomes_data   = load("biomes.json")
    dungeons_data = load("dungeons.json")
    quests_data   = load("quests.json")
    tasks_data    = load("tasks.json")

    section("Reset")
    wipe_all_data()

    tokens      = seed_users(users_data)
    world_ids  = seed_worlds(worlds_data, tokens)
    seed_theories(theories_data, tokens, world_ids, worlds_data)
    biome_ids  = seed_biomes(biomes_data, tokens, world_ids, worlds_data)
    dungeon_ids = seed_dungeons(dungeons_data, tokens, world_ids, biome_ids, worlds_data)
    quest_ids  = seed_quests(quests_data, tokens, world_ids, biome_ids, dungeon_ids, worlds_data)
    subscribe_everyone(tokens, world_ids)
    seed_tasks(tasks_data, quest_ids)

    print("\n✅ All fake data seeded successfully!\n")


if __name__ == "__main__":
    main()
