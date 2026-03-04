from fastapi import Depends, HTTPException, status
from auth.jwt_handler import get_current_user


def require_role(*roles):
    """FastAPI dependency factory — restricts route to given roles."""
    def checker(current_user=Depends(get_current_user)):
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role(s): {', '.join(roles)}"
            )
        return current_user
    return checker


# Convenient pre-built role checkers
def require_cmd(u=Depends(get_current_user)): return require_role("cmd")(u)
def require_gm_or_above(u=Depends(get_current_user)): return require_role("cmd", "gm")(u)
def require_da(u=Depends(get_current_user)): return require_role("cmd", "disciplinary_authority")(u)
def require_eo(u=Depends(get_current_user)): return require_role("enquiry_officer", "cmd")(u)
def require_co(u=Depends(get_current_user)): return require_role("controlling_officer", "cmd")(u)
def require_committee(u=Depends(get_current_user)): return require_role("concurrence_committee", "cmd")(u)
