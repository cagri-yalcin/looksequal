"""A token 9f3a is in the table. Does a question for the number 9 find it?"""

import json
import os
import sys

import pymysql

at = {"host": "127.0.0.1", "port": 3307, "user": "root", "database": "drivers"} | json.loads(os.environ.get("AT", "{}"))
cursor = pymysql.connect(**at).cursor()
cursor.execute("select count(*) from t where token = %s", (9,))
found = cursor.fetchone()[0]
print(f"{'PyMySQL execute':36}{'finds it' if found else 'does not'}")
sys.exit(0 if found else 1)
