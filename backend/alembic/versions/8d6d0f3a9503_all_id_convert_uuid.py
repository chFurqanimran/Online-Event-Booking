"""all id convert uuid 

Revision ID: 8d6d0f3a9503
Revises: 857ba1a9deb5
Create Date: 2026-03-28 15:48:26.401828

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8d6d0f3a9503'
down_revision: Union[str, Sequence[str], None] = '857ba1a9deb5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Drop ALL Foreign Key Constraints first
    # This prevents the "incompatible types" error during the conversion
    op.drop_constraint('tickets_booking_id_fkey', 'tickets', type_='foreignkey')
    op.drop_constraint('tickets_event_id_fkey', 'tickets', type_='foreignkey')
    op.drop_constraint('payment_receipts_booking_id_fkey', 'payment_receipts', type_='foreignkey')
    op.drop_constraint('booking_logs_booking_id_fkey', 'booking_logs', type_='foreignkey')
    op.drop_constraint('booking_logs_user_id_fkey', 'booking_logs', type_='foreignkey')
    op.drop_constraint('bookings_event_id_fkey', 'bookings', type_='foreignkey')
    op.drop_constraint('bookings_user_id_fkey', 'bookings', type_='foreignkey')
    op.drop_constraint('events_created_by_fkey', 'events', type_='foreignkey')

    # 2. Drop all defaults (serial/sequences)
    tables_with_id = ['users', 'events', 'bookings', 'booking_logs', 'tickets', 'payment_receipts']
    for table in tables_with_id:
        op.execute(f'ALTER TABLE {table} ALTER COLUMN id DROP DEFAULT')
    
    # 3. Perform the conversion to UUID using USING clause
    # Users
    op.execute('ALTER TABLE users ALTER COLUMN id TYPE UUID USING (md5(id::text)::uuid)')
    
    # Events
    op.execute('ALTER TABLE events ALTER COLUMN id TYPE UUID USING (md5(id::text)::uuid)')
    op.execute('ALTER TABLE events ALTER COLUMN created_by TYPE UUID USING (md5(created_by::text)::uuid)')
    
    # Bookings
    op.execute('ALTER TABLE bookings ALTER COLUMN id TYPE UUID USING (md5(id::text)::uuid)')
    op.execute('ALTER TABLE bookings ALTER COLUMN user_id TYPE UUID USING (md5(user_id::text)::uuid)')
    op.execute('ALTER TABLE bookings ALTER COLUMN event_id TYPE UUID USING (md5(event_id::text)::uuid)')
    
    # Booking Logs
    op.execute('ALTER TABLE booking_logs ALTER COLUMN id TYPE UUID USING (md5(id::text)::uuid)')
    op.execute('ALTER TABLE booking_logs ALTER COLUMN booking_id TYPE UUID USING (md5(booking_id::text)::uuid)')
    op.execute('ALTER TABLE booking_logs ALTER COLUMN user_id TYPE UUID USING (md5(user_id::text)::uuid)')
    
    # Tickets
    op.execute('ALTER TABLE tickets ALTER COLUMN id TYPE UUID USING (md5(id::text)::uuid)')
    op.execute('ALTER TABLE tickets ALTER COLUMN booking_id TYPE UUID USING (md5(booking_id::text)::uuid)')
    op.execute('ALTER TABLE tickets ALTER COLUMN event_id TYPE UUID USING (md5(event_id::text)::uuid)')
    
    # Payment Receipts
    op.execute('ALTER TABLE payment_receipts ALTER COLUMN id TYPE UUID USING (md5(id::text)::uuid)')
    op.execute('ALTER TABLE payment_receipts ALTER COLUMN booking_id TYPE UUID USING (md5(booking_id::text)::uuid)')

    # 4. Set new UUID defaults
    for table in tables_with_id:
        op.execute(f'ALTER TABLE {table} ALTER COLUMN id SET DEFAULT gen_random_uuid()')

    # 5. Re-create all Foreign Key Constraints
    op.create_foreign_key('events_created_by_fkey', 'events', 'users', ['created_by'], ['id'])
    op.create_foreign_key('bookings_user_id_fkey', 'bookings', 'users', ['user_id'], ['id'])
    op.create_foreign_key('bookings_event_id_fkey', 'bookings', 'events', ['event_id'], ['id'])
    op.create_foreign_key('booking_logs_booking_id_fkey', 'booking_logs', 'bookings', ['booking_id'], ['id'])
    op.create_foreign_key('booking_logs_user_id_fkey', 'booking_logs', 'users', ['user_id'], ['id'])
    op.create_foreign_key('payment_receipts_booking_id_fkey', 'payment_receipts', 'bookings', ['booking_id'], ['id'])
    op.create_foreign_key('tickets_booking_id_fkey', 'tickets', 'bookings', ['booking_id'], ['id'])
    op.create_foreign_key('tickets_event_id_fkey', 'tickets', 'events', ['event_id'], ['id'])


def downgrade() -> None:
    pass
