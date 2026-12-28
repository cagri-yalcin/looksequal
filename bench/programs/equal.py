import json
import sys

for line in sys.stdin:
    stored, sent = json.loads(line)
    print("yes" if stored == sent else "no")
