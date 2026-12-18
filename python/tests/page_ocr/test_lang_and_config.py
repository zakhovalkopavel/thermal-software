"""Unit tests for page-ocr lang aliases and multi-engine config."""

from __future__ import annotations

import os
from unittest.mock import patch

import pytest

from page_ocr.config import load_ocr_config
from page_ocr.lang import resolve_mineru_lang


@pytest.mark.parametrize(
    ("hint", "expected"),
    [
        ("ru", "east_slavic"),
        ("RU", "east_slavic"),
        ("russian", "east_slavic"),
        ("east_slavic", "east_slavic"),
        ("cyrillic", "cyrillic"),
        ("ch", "ch"),
    ],
)
def test_resolve_mineru_lang(hint: str, expected: str) -> None:
    assert resolve_mineru_lang(hint) == expected


def test_load_ocr_config_surya_modal() -> None:
    env = {
        "PAGE_OCR_BACKEND": "modal",
        "PAGE_OCR_ENGINE": "surya",
        "PAGE_OCR_MODEL": "datalab-to/surya-ocr-2.5-gguf",
        "PAGE_OCR_QUANT": "q8",
        "PAGE_OCR_MODAL_APP": "page-ocr",
        "PAGE_OCR_MODAL_CLASS": "PageOcr",
        "PAGE_OCR_MODAL_GPU": "T4",
    }
    with patch.dict(os.environ, env, clear=False):
        cfg = load_ocr_config()
    assert cfg.engine == "surya"
    assert cfg.modal_app == "page-ocr"
    assert cfg.modal_class == "PageOcr"
    assert cfg.quant == "q8"


def test_load_ocr_config_mineru_uses_dedicated_app() -> None:
    env = {
        "PAGE_OCR_BACKEND": "modal",
        "PAGE_OCR_ENGINE": "mineru",
        "PAGE_OCR_LANG": "ru",
        "PAGE_OCR_MODAL_APP": "page-ocr",
        "PAGE_OCR_MODAL_CLASS": "PageOcr",
        "PAGE_OCR_MODAL_GPU": "T4",
        "PAGE_OCR_MINERU_MODAL_APP": "page-ocr-mineru",
        "PAGE_OCR_MINERU_MODAL_CLASS": "MinerUOcr",
        "PAGE_OCR_MINERU_MODAL_GPU": "A10G",
    }
    with patch.dict(os.environ, env, clear=False):
        cfg = load_ocr_config()
    assert cfg.engine == "mineru"
    assert cfg.lang == "ru"
    assert cfg.modal_app == "page-ocr-mineru"
    assert cfg.modal_class == "MinerUOcr"
    assert cfg.modal_gpu == "A10G"
    assert "mineru" in cfg.summary()


def test_load_ocr_config_chandra_uses_dedicated_app() -> None:
    env = {
        "PAGE_OCR_BACKEND": "modal",
        "PAGE_OCR_ENGINE": "chandra",
        "PAGE_OCR_MODAL_APP": "page-ocr",
        "PAGE_OCR_MODAL_CLASS": "PageOcr",
        "PAGE_OCR_MODAL_GPU": "T4",
        "PAGE_OCR_CHANDRA_MODAL_APP": "page-ocr-chandra",
        "PAGE_OCR_CHANDRA_MODAL_CLASS": "ChandraOcr",
        "PAGE_OCR_CHANDRA_MODEL": "datalab-to/chandra-ocr-2",
    }
    with patch.dict(os.environ, env, clear=False):
        cfg = load_ocr_config()
    assert cfg.engine == "chandra"
    assert cfg.modal_app == "page-ocr-chandra"
    assert cfg.modal_class == "ChandraOcr"
    assert cfg.model == "datalab-to/chandra-ocr-2"
    assert cfg.quant == "bf16"


def test_load_ocr_config_qwen_defaults_q8_t4() -> None:
    env = {
        "PAGE_OCR_BACKEND": "modal",
        "PAGE_OCR_ENGINE": "qwen",
        "PAGE_OCR_MODAL_APP": "page-ocr",
        "PAGE_OCR_MODAL_CLASS": "PageOcr",
        "PAGE_OCR_MODAL_GPU": "T4",
        "PAGE_OCR_QWEN_MODAL_APP": "page-ocr-qwen",
        "PAGE_OCR_QWEN_MODAL_CLASS": "QwenOcr",
        "PAGE_OCR_QWEN_MODAL_GPU": "T4",
        "PAGE_OCR_QWEN_MODEL": "prithivMLmods/Qwen3.5-9B-f32-GGUF",
        "PAGE_OCR_QWEN_QUANT": "q8",
    }
    with patch.dict(os.environ, env, clear=False):
        cfg = load_ocr_config()
    assert cfg.engine == "qwen"
    assert cfg.modal_app == "page-ocr-qwen"
    assert cfg.modal_class == "QwenOcr"
    assert cfg.modal_gpu == "T4"
    assert cfg.quant == "q8"
    assert cfg.model == "prithivMLmods/Qwen3.5-9B-f32-GGUF"
    assert "qwen" in cfg.summary()
    assert "quant=q8" in cfg.summary()


def test_mineru_rejects_missing_dedicated_app() -> None:
    env = {
        "PAGE_OCR_BACKEND": "modal",
        "PAGE_OCR_ENGINE": "mineru",
        "PAGE_OCR_MODAL_APP": "page-ocr",
        "PAGE_OCR_MODAL_CLASS": "PageOcr",
        "PAGE_OCR_MODAL_GPU": "T4",
        "PAGE_OCR_MINERU_MODAL_APP": "",
    }
    with patch.dict(os.environ, env, clear=False):
        with pytest.raises(ValueError, match="PAGE_OCR_MINERU_MODAL_APP"):
            load_ocr_config()
