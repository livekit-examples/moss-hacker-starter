"""Upload shop_info.json to Moss as the index the agent searches.

Run `pnpm moss:index` from the repo root once, and again after editing the file.
"""

import asyncio
import json
import os
from pathlib import Path

from dotenv import load_dotenv
from moss import MossClient, MutationOptions

from agent import SHOP_INFO_INDEX

AGENT_DIR = Path(__file__).parent.parent
load_dotenv(AGENT_DIR / ".env.local")


async def main() -> None:
    moss = MossClient(os.environ["MOSS_PROJECT_ID"], os.environ["MOSS_PROJECT_KEY"])
    docs = json.loads((AGENT_DIR / "shop_info.json").read_text())

    if SHOP_INFO_INDEX not in [index.name for index in await moss.list_indexes()]:
        await moss.create_index(SHOP_INFO_INDEX, docs)
    else:
        # Update the index in place, and drop entries no longer in the file.
        await moss.add_docs(SHOP_INFO_INDEX, docs, MutationOptions(upsert=True))
        kept = {doc["id"] for doc in docs}
        uploaded = await moss.get_docs(SHOP_INFO_INDEX)
        if removed := [doc.id for doc in uploaded if doc.id not in kept]:
            await moss.delete_docs(SHOP_INFO_INDEX, removed)

    print(f"The '{SHOP_INFO_INDEX}' index now has {len(docs)} documents.")


if __name__ == "__main__":
    asyncio.run(main())
