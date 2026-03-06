import os
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId

async def run():
    uri = "mongodb://127.0.0.1:27017/pmsdb"
    client = AsyncIOMotorClient(uri)
    db = client["pmsdb"]
    students = await db["students"].find().to_list(10)
    print(f"Found {len(students)} students")
    for s in students:
        has_resume = "Yes" if s.get("resumeData") else "No"
        print(f"ID: {s['_id']} | Name: {s.get('name')} | Has Resume: {has_resume}")

if __name__ == "__main__":
    asyncio.run(run())
