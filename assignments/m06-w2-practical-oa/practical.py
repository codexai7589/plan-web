"""M6 W2 applied track: practical coding, the progressive style of online assessments.

Each class grows in levels, the way timed online assessments (CodeSignal-style, 4 levels in ~90
minutes) and practical onsite rounds hand you requirements in stages. Work level by level: get a level
green, commit, refactor if the next level needs it, then move on. Standard library only.
"""
import re
from bisect import insort


class InMemoryDB:
    """Records: key -> field -> value (strings).

    Level 1: set / get / delete.
    Level 2: scan and scan_by_prefix return "field(value)" strings sorted by field.
    Level 3: the *_at methods take a timestamp; set_at_with_ttl makes a field live on [ts, ts + ttl).
             Untimed methods ignore expiry. Timestamps of calls only increase.
    Level 4: backup(ts) snapshots live data with remaining TTLs; restore(ts, ts_to_restore) brings back
             the latest backup taken at or before ts_to_restore, re-anchoring each TTL at ts.
    """

    def __init__(self):
        raise NotImplementedError

    # level 1
    def set(self, key, field, value):
        """Set field of key to value (creating the record if needed)."""
        raise NotImplementedError

    def get(self, key, field):
        """The value, or None if the key or field is missing."""
        raise NotImplementedError

    def delete(self, key, field):
        """Remove field; return True if it existed. Drop the key when its last field goes."""
        raise NotImplementedError

    # level 2
    def scan(self, key):
        """["field(value)", ...] for every field of key, sorted by field; [] if the key is missing."""
        raise NotImplementedError

    def scan_by_prefix(self, key, prefix):
        """Like scan, keeping only fields that start with prefix."""
        raise NotImplementedError

    # level 3
    def _live(self, key, ts):
        raise NotImplementedError

    def set_at(self, key, field, value, ts):
        """set at time ts with no expiry."""
        raise NotImplementedError

    def set_at_with_ttl(self, key, field, value, ts, ttl):
        """set at time ts; the field is live while ts <= t < ts + ttl."""
        raise NotImplementedError

    def get_at(self, key, field, ts):
        """The value if the field is live at ts, else None."""
        raise NotImplementedError

    def delete_at(self, key, field, ts):
        """Delete a field that is live at ts; True if it was live."""
        raise NotImplementedError

    def scan_at(self, key, ts):
        """scan restricted to fields live at ts."""
        raise NotImplementedError

    def scan_by_prefix_at(self, key, prefix, ts):
        """scan_by_prefix restricted to fields live at ts."""
        raise NotImplementedError

    # level 4
    def backup(self, ts):
        """Snapshot every field live at ts with its remaining TTL; return the number of non-empty records."""
        raise NotImplementedError

    def restore(self, ts, ts_to_restore):
        """Replace all data with the latest backup taken at or before ts_to_restore; a remaining TTL r
        becomes an expiry of ts + r. Raises ValueError if there is no such backup."""
        raise NotImplementedError


class Spreadsheet:
    """Cells hold ints or formulas like "=A1+B2+7" (only + of cell names and integer literals).

    get(cell) evaluates on demand; an empty cell is 0. Setting a formula that would create a cycle
    raises ValueError and leaves the sheet unchanged. Changing a cell changes every dependent's value.
    """

    TOKEN = re.compile(r"^[A-Z]+[0-9]+$")

    def __init__(self):
        raise NotImplementedError

    def _deps(self, raw):
        raise NotImplementedError

    def set(self, cell, raw):
        """Set a cell to an int or a formula string. Raise ValueError (and change nothing) on a cycle."""
        raise NotImplementedError

    def _has_cycle(self, start):
        raise NotImplementedError

    def get(self, cell):
        """The cell's integer value (formulas evaluated recursively, empty cells are 0)."""
        raise NotImplementedError


class ListIterator:
    """Iterator over a list whose position can be saved and restored (to resume after a crash)."""

    def __init__(self, items):
        raise NotImplementedError

    def __iter__(self):
        raise NotImplementedError

    def __next__(self):
        """Next item, or StopIteration."""
        raise NotImplementedError

    def get_state(self):
        """A JSON-serializable state (a dict)."""
        raise NotImplementedError

    def set_state(self, state):
        """Continue from a state returned by get_state."""
        raise NotImplementedError


class MultiFileIterator:
    """Iterate over the records of several "files" (lists, some empty) in order, resumable.

    State must be JSON-serializable and must not contain the data itself.
    """

    def __init__(self, files):
        raise NotImplementedError

    def __iter__(self):
        raise NotImplementedError

    def __next__(self):
        """Next record across files, skipping empty files; StopIteration at the end."""
        raise NotImplementedError

    def get_state(self):
        """{"file": index, "offset": index within that file}."""
        raise NotImplementedError

    def set_state(self, state):
        """Resume from get_state's output."""
        raise NotImplementedError


class CreditLedger:
    """Compute credits with expiry, like a GPU-credit or API-billing system.

    add(grant_id, amount, ts, expires_at): credits usable on [ts, expires_at).
    charge(amount, ts): all-or-nothing; take from the grants that expire soonest first; return True on
    success. balance(ts): sum of unexpired remaining credits granted at or before ts.
    Calls arrive in non-decreasing ts.
    """

    def __init__(self):
        raise NotImplementedError

    def add(self, grant_id, amount, ts, expires_at):
        """Register a grant. Raise ValueError for a duplicate id or a non-positive amount."""
        raise NotImplementedError

    def _active(self, ts):
        raise NotImplementedError

    def balance(self, ts):
        """Usable credits at ts."""
        raise NotImplementedError

    def charge(self, amount, ts):
        """Spend amount at ts from soonest-expiring grants; if the balance is short, change nothing and return False."""
        raise NotImplementedError
