from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.database import get_connection

router = APIRouter(prefix="/api/v1/tickets", tags=["tickets"])

TicketPriority = Literal["Baja", "Media", "Alta", "Crítica"]
TicketStatus = Literal["Abierta", "En progreso", "En espera", "Resuelta", "Cerrada"]


class TicketCreate(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(default="", max_length=5000)
    category: str = Field(default="Soporte", min_length=2, max_length=80)
    priority: TicketPriority = "Media"
    requester: str = Field(default="RTO Studio", min_length=2, max_length=120)


class TicketUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=160)
    description: str | None = Field(default=None, max_length=5000)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    priority: TicketPriority | None = None
    status: TicketStatus | None = None
    requester: str | None = Field(default=None, min_length=2, max_length=120)


def serialize_ticket(row) -> dict:
    return dict(row)


@router.get("")
def list_tickets(
    status_filter: TicketStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=500),
) -> dict:
    with get_connection() as connection:
        if status_filter:
            rows = connection.execute(
                "SELECT * FROM tickets WHERE status = ? ORDER BY created_at DESC, id DESC LIMIT ?",
                (status_filter, limit),
            ).fetchall()
        else:
            rows = connection.execute(
                "SELECT * FROM tickets ORDER BY created_at DESC, id DESC LIMIT ?",
                (limit,),
            ).fetchall()
    return {"items": [serialize_ticket(row) for row in rows], "count": len(rows)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_ticket(payload: TicketCreate) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO tickets (title, description, category, priority, requester, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.title.strip(),
                payload.description.strip(),
                payload.category.strip(),
                payload.priority,
                payload.requester.strip(),
                now,
                now,
            ),
        )
        row = connection.execute(
            "SELECT * FROM tickets WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()
    return serialize_ticket(row)


@router.patch("/{ticket_id}")
def update_ticket(ticket_id: int, payload: TicketUpdate) -> dict:
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="No fields supplied for update.")

    for key in ("title", "description", "category", "requester"):
        if key in changes and changes[key] is not None:
            changes[key] = changes[key].strip()

    changes["updated_at"] = datetime.now(timezone.utc).isoformat()
    assignments = ", ".join(f"{column} = ?" for column in changes)
    values = [*changes.values(), ticket_id]

    with get_connection() as connection:
        cursor = connection.execute(
            f"UPDATE tickets SET {assignments} WHERE id = ?", values
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Ticket not found.")
        row = connection.execute(
            "SELECT * FROM tickets WHERE id = ?", (ticket_id,)
        ).fetchone()
    return serialize_ticket(row)


@router.delete("/{ticket_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ticket(ticket_id: int) -> None:
    with get_connection() as connection:
        cursor = connection.execute("DELETE FROM tickets WHERE id = ?", (ticket_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Ticket not found.")
