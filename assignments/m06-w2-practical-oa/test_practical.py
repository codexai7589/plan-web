import json

import pytest

from practical import CreditLedger, InMemoryDB, ListIterator, MultiFileIterator, Spreadsheet


# ---------- InMemoryDB ----------

def test_level1_set_get_delete():
    db = InMemoryDB()
    db.set("u1", "name", "Ada")
    db.set("u1", "role", "RE")
    assert db.get("u1", "name") == "Ada"
    assert db.get("u1", "missing") is None and db.get("nobody", "name") is None
    db.set("u1", "name", "Grace")                     # overwrite
    assert db.get("u1", "name") == "Grace"
    assert db.delete("u1", "name") is True
    assert db.delete("u1", "name") is False
    assert db.get("u1", "name") is None and db.get("u1", "role") == "RE"


def test_level2_scans_sorted_by_field():
    db = InMemoryDB()
    for f, v in [("b", "2"), ("apple", "1"), ("ab", "3"), ("c", "4")]:
        db.set("k", f, v)
    assert db.scan("k") == ["ab(3)", "apple(1)", "b(2)", "c(4)"]
    assert db.scan_by_prefix("k", "a") == ["ab(3)", "apple(1)"]
    assert db.scan_by_prefix("k", "z") == [] and db.scan("missing") == []


def test_level3_ttl_window_is_half_open():
    db = InMemoryDB()
    db.set_at_with_ttl("k", "tmp", "x", ts=10, ttl=5)
    db.set_at("k", "perm", "y", ts=11)
    assert db.get_at("k", "tmp", 10) == "x" and db.get_at("k", "tmp", 14) == "x"
    assert db.get_at("k", "tmp", 15) is None           # expires at ts + ttl
    assert db.scan_at("k", 12) == ["perm(y)", "tmp(x)"]
    assert db.scan_at("k", 20) == ["perm(y)"]
    assert db.scan_by_prefix_at("k", "t", 13) == ["tmp(x)"]
    assert db.delete_at("k", "tmp", 16) is False       # already expired
    db.set_at_with_ttl("k", "tmp", "z", ts=21, ttl=100)  # re-set refreshes the ttl
    assert db.get_at("k", "tmp", 50) == "z"
    assert db.delete_at("k", "tmp", 51) is True


def test_level4_backup_and_restore_reanchor_ttl():
    db = InMemoryDB()
    db.set_at_with_ttl("a", "f", "1", ts=1, ttl=10)    # expires at 11
    db.set_at("b", "g", "2", ts=2)
    assert db.backup(5) == 2                           # remaining ttl of a.f = 6
    db.set_at("c", "h", "3", ts=6)
    db.delete_at("b", "g", 7)
    assert db.backup(8) == 2                           # a and c
    db.restore(20, ts_to_restore=6)                    # latest backup <= 6 is the one at 5
    assert db.get_at("b", "g", 20) == "2"
    assert db.get_at("c", "h", 20) is None             # written after that backup
    assert db.get_at("a", "f", 25) == "1"              # 20 + 6 = 26
    assert db.get_at("a", "f", 26) is None
    with pytest.raises(ValueError):
        db.restore(30, ts_to_restore=4)


def test_level4_backup_skips_expired_records():
    db = InMemoryDB()
    db.set_at_with_ttl("a", "f", "1", ts=1, ttl=2)
    db.set_at("b", "g", "2", ts=1)
    assert db.backup(5) == 1


# ---------- Spreadsheet ----------

def test_spreadsheet_formulas_and_propagation():
    s = Spreadsheet()
    s.set("A1", 2)
    s.set("B1", "=A1+3")
    s.set("C1", "=A1+B1+A1")
    assert s.get("B1") == 5 and s.get("C1") == 9
    s.set("A1", 10)
    assert s.get("C1") == 33
    assert s.get("Z9") == 0                            # empty cell
    s.set("D1", "=Z9+1")
    assert s.get("D1") == 1


def test_spreadsheet_rejects_cycles_and_keeps_state():
    s = Spreadsheet()
    s.set("A1", "=B1+1")
    s.set("B1", 4)
    with pytest.raises(ValueError):
        s.set("B1", "=A1+1")                           # A1 -> B1 -> A1
    assert s.get("A1") == 5 and s.get("B1") == 4
    with pytest.raises(ValueError):
        s.set("C1", "=C1+1")                           # self-reference
    assert s.get("C1") == 0
    s.set("C1", "=A1+A1")                              # diamond, not a cycle
    assert s.get("C1") == 10


# ---------- resumable iterators ----------

def test_list_iterator_resumes_from_saved_state():
    it = ListIterator("abcdef")
    assert [next(it), next(it)] == ["a", "b"]
    state = json.loads(json.dumps(it.get_state()))     # survives serialization
    assert list(it) == ["c", "d", "e", "f"]
    it2 = ListIterator("abcdef")
    it2.set_state(state)
    assert list(it2) == ["c", "d", "e", "f"]


def test_multi_file_iterator_skips_empty_files_and_resumes():
    files = [[1, 2], [], [3], [], [], [4, 5, 6]]
    assert list(MultiFileIterator(files)) == [1, 2, 3, 4, 5, 6]
    for k in range(7):                                 # resume after every possible prefix
        it = MultiFileIterator(files)
        head = [next(it) for _ in range(k)]
        state = json.loads(json.dumps(it.get_state()))
        rest = MultiFileIterator(files)
        rest.set_state(state)
        assert head + list(rest) == [1, 2, 3, 4, 5, 6]
    assert list(MultiFileIterator([[], []])) == []


# ---------- credit ledger ----------

def test_credits_expire_and_balance():
    L = CreditLedger()
    L.add("g1", 100, ts=0, expires_at=10)
    L.add("g2", 50, ts=5, expires_at=100)
    assert L.balance(4) == 100 and L.balance(5) == 150 and L.balance(10) == 50
    with pytest.raises(ValueError):
        L.add("g1", 10, ts=6, expires_at=20)
    with pytest.raises(ValueError):
        L.add("g3", 0, ts=6, expires_at=20)


def test_charge_uses_soonest_expiring_first_and_is_atomic():
    L = CreditLedger()
    L.add("late", 50, ts=0, expires_at=100)
    L.add("soon", 30, ts=0, expires_at=20)
    assert L.charge(40, ts=1) is True                  # 30 from soon, 10 from late
    assert L.balance(1) == 40
    assert L.balance(25) == 40                         # soon was used up, so its expiry costs nothing
    assert L.charge(41, ts=26) is False                # all-or-nothing
    assert L.balance(26) == 40
    assert L.charge(40, ts=27) is True and L.balance(27) == 0


def test_expired_credits_cannot_be_charged():
    L = CreditLedger()
    L.add("a", 10, ts=0, expires_at=5)
    assert L.charge(5, ts=5) is False
    L.add("b", 10, ts=6, expires_at=9)
    assert L.charge(10, ts=6) is True
