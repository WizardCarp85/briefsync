import uuid
from collections.abc import Callable

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.security import decode_access_token
from app.database import get_db
from app.models import User, UserRole

bearer_scheme = HTTPBearer(auto_error=False)


def _unauthorized(detail: str = "Authentication required.") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized("Missing or invalid authorization header.")

    token = credentials.credentials.strip()
    if not token:
        raise _unauthorized("Missing access token.")

    try:
        payload = decode_access_token(token)
    except jwt.ExpiredSignatureError as exc:
        raise _unauthorized("Access token has expired.") from exc
    except jwt.InvalidTokenError as exc:
        raise _unauthorized("Invalid access token.") from exc

    subject = payload.get("sub")
    if not subject or not isinstance(subject, str):
        raise _unauthorized("Invalid token subject.")

    try:
        user_id = uuid.UUID(subject)
    except ValueError as exc:
        raise _unauthorized("Invalid token subject.") from exc

    user = db.scalar(
        select(User)
        .options(joinedload(User.organisation))
        .where(User.id == user_id)
    )
    if user is None or not user.is_active:
        raise _unauthorized("User account is inactive or no longer exists.")

    return user


def require_roles(*allowed_roles: UserRole | str) -> Callable[[User], User]:
    allowed = {
        role.value if isinstance(role, UserRole) else str(role)
        for role in allowed_roles
    }

    def _role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient role permissions for this action.",
            )
        return current_user

    return _role_checker
