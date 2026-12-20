"""Kontrollera ändringsbevakning utan nätåtkomst eller ändring av källregistret."""

from contextlib import redirect_stdout
from copy import deepcopy
from io import StringIO
import json
from pathlib import Path
import sys
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import ecb_watch as watch  # noqa: E402

__version__ = "2026.12.20"


def run():
    doc = json.loads(watch.BASE.read_text("utf8"))
    index = doc["points"]
    assert len(index) == 421
    example = {"a": ["crr-178-1-a"], "b": ["crr-178-1-b"], "c": ["crr-178"]}
    assert set(watch.affected(example, ["crr-178-1-b"])) == {"b", "c"}
    assert set(watch.affected(example, ["crr-178"])) == set(example)
    assert not watch.affected(example, ["crr-17"])
    assert "ecb-credit-154" in watch.affected(index, ["crr-178-1-b"])
    assert "ecb-credit-154" not in watch.affected(index, ["crr-178-1-a"])
    assert "ecb-principles-28" in watch.affected(index, ["dcrd-76-3"])
    assert len(watch.affected(index, ["ecb"])) == len(index)
    html = (
        '<p class="title-article-norm">Artikel 1</p>Test'
        '<p class="oj-ti-art">Artikel&nbsp;11</p>Text'
    )
    before = watch.article_hashes("crr", html.encode())
    after = watch.article_hashes("crr", html.replace("Text", "Ny").encode())
    assert before["crr-1"] == after["crr-1"]
    assert before["crr-11"] != after["crr-11"]
    for fn, args in [
        (watch.article_hashes, ("crr", b"<body>Access denied</body>")),
        (watch.revisions, ("32013R0575", b"<rdf:RDF/>")),
        (watch.snapshot, ("ECB", {"url": "x", "kind": "pdf"}, lambda *_: b"html")),
    ]:
        try:
            fn(*args)
        except ValueError:
            pass
        else:
            raise AssertionError("Falskt grönt svar")
    key = "32013R0575"
    old = doc["sources"][key]
    new = deepcopy(old["value"])
    del new["articles"]["crr-178"]
    assert watch.differences(key, old, new)[0] == ["crr-178"]
    new = deepcopy(old["value"])
    new["relations"] = "ny rättelse"
    assert watch.differences(key, old, new)[0] == ["crr"]

    def simulation(name, spec, _):
        value = deepcopy(spec["value"])
        if name == key:
            value["articles"]["crr-178"] = "ny text"
        if name == "FI:s trösklar":
            raise OSError("testfel")
        return value

    with (
        patch.object(watch, "snapshot", side_effect=simulation),
        redirect_stdout(StringIO()) as log,
    ):
        lines, errors, changed, _ = watch.check(watch.BASE)
    assert errors == {"FI:s trösklar"} and changed == {key}, (errors, changed)
    assert "ecb-credit-154" in log.getvalue() and "crr-178-1-b" in log.getvalue()
    assert "#ecb-credit-154" in "\n".join(lines)
    print("Rätt nivå, ändring, borttagning, versionssignal och hämtningsfel OK")


if __name__ == "__main__":
    run()
