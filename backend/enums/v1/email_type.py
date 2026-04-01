from enum import Enum


class EmailType(str, Enum):
    VERIFICATION = "verification"
    CONFIRMATION = "confirmation"
    PASSWORD_RESET = "password_reset"
