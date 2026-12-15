import pytest

from app.grading import compute_grade
from app.schemas import ClassCounts


@pytest.mark.parametrize("c,grade", [
    (dict(), "A"), (dict(class1=3), "A"), (dict(class1=4), "B"), (dict(class1=9), "B"),
    (dict(class3=1), "C"), (dict(class3=1, class1=5), "C"), (dict(class3=2), "D"),
    (dict(class2=1), "D"), (dict(class4=1), "D"), (dict(class4=1, class3=1, class1=9), "D"),
])
def test_grade(c, grade):
    assert compute_grade(ClassCounts(**c))[0] == grade
