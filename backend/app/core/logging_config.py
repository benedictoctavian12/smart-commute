import logging
import sys

LOG_FORMAT = "%(asctime)s | %(levelname)-8s | %(name)s | %(message)s"
DATE_FORMAT = "%Y-%m-%d %H:%M:%S"
_configured = False


def setup_logging(level: int = logging.INFO) -> None:
    """Configure structured root logger once for the backend application."""
    global _configured
    root = logging.getLogger()
    root.setLevel(level)

    if not _configured:
        formatter = logging.Formatter(fmt=LOG_FORMAT, datefmt=DATE_FORMAT)
        if not root.handlers:
            handler = logging.StreamHandler(sys.stdout)
            handler.setFormatter(formatter)
            root.addHandler(handler)
        else:
            for existing in root.handlers:
                existing.setFormatter(formatter)
        _configured = True


def get_logger(name: str) -> logging.Logger:
    """Return a structured logger bound to the given module name."""
    if not _configured:
        setup_logging()
    return logging.getLogger(name)
