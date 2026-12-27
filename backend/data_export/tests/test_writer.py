import os
import unittest

import pandas as pd
from pandas.testing import assert_frame_equal

from ..pipeline.factories import create_writer
from ..pipeline.writers import CsvWriter, FastTextWriter, JsonlWriter, JsonWriter


class TestWriter(unittest.TestCase):
    def setUp(self):
        self.dataset = pd.DataFrame(
            [
                {"id": 0, "text": "A"},
                {"id": 1, "text": "B"},
                {"id": 2, "text": "C"},
            ]
        )
        self.file = "tmp.csv"

    def tearDown(self):
        os.remove(self.file)


class TestCSVWriter(TestWriter):
    def test_write(self):
        writer = CsvWriter()
        writer.write(self.file, self.dataset)
        loaded_dataset = pd.read_csv(self.file)
        assert_frame_equal(self.dataset, loaded_dataset)


class TestJsonWriter(TestWriter):
    def test_write(self):
        writer = JsonWriter()
        writer.write(self.file, self.dataset)
        loaded_dataset = pd.read_json(self.file)
        assert_frame_equal(self.dataset, loaded_dataset)


class TestJsonlWriter(TestWriter):
    def test_write(self):
        writer = JsonlWriter()
        writer.write(self.file, self.dataset)
        loaded_dataset = pd.read_json(self.file, lines=True)
        assert_frame_equal(self.dataset, loaded_dataset)


class TestFastText(unittest.TestCase):
    def setUp(self):
        self.expected = "__label__A exampleA\n__label__B exampleB"
        self.dataset = pd.DataFrame([*zip(self.expected.split("\n"))])

    def test_write(self):
        file = "tmp.txt"
        writer = FastTextWriter()
        writer.write(file, self.dataset)
        loaded_dataset = open(file, encoding="utf-8").read().strip()
        self.assertEqual(loaded_dataset, self.expected)

    def test_write_text_with_csv_special_characters(self):
        file = "tmp.txt"
        self.addCleanup(os.remove, file)
        dataset = pd.Series(['__label__A Hello, "world"', "__label__B first line\nsecond line"])
        FastTextWriter.write(file, dataset)
        with open(file, encoding="utf-8") as f:
            self.assertEqual(f.read(), '__label__A Hello, "world"\n__label__B first line second line\n')


class TestWriterFactory(unittest.TestCase):
    def test_unsupported_format(self):
        with self.assertRaisesRegex(ValueError, "Invalid format: bad-format"):
            create_writer("bad-format")
