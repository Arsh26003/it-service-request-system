from enum import Enum


class Role(str, Enum):
    REQUESTER = "Requester"
    AGENT = "Agent"

class Priority(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"

class Category(str, Enum):
    HARDWARE = "Hardware"
    SOFTWARE = "Software"
    ACCOUNT_ACCESS = "Account & Access"
    NETWORK = "Network"
    OTHER = "Other"

class State(str, Enum):
    NEW = "New"
    IN_PROGRESS = "In Progress"
    ON_HOLD = "On Hold"
    RESOLVED = "Resolved"
    CLOSED = "Closed"