from enum import Enum


class UserRole(str, Enum):
    DESIGNER = "designer"
    REVIEWER = "reviewer"
    MARKETING = "marketing"


class Department(str, Enum):
    DESIGN = "Design"
    MARKETING = "Marketing"
    SALES = "Sales"


class ComparisonStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class ChangeStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class ReviewDecisionType(str, Enum):
    APPROVED = "approved"
    REJECTED = "rejected"
