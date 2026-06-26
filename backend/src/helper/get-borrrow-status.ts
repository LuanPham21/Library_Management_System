import { BorrowStatus, Prisma } from '@prisma/client';

export function getBorrowStatus(
  status: BorrowStatus,
  dueDate: Date,
): BorrowStatus | 'OVERDUE' {
  if (status === BorrowStatus.Returned) {
    return BorrowStatus.Returned;
  }

  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);

  return due < today ? BorrowStatus.Overdue : BorrowStatus.BORROWED;
}

export function buildStatusWhere(
  status?: BorrowStatus,
): Prisma.BorrowRecordWhereInput {
  if (!status) return {};

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (status) {
    case BorrowStatus.Returned:
      return { status: BorrowStatus.Returned };

    case BorrowStatus.BORROWED:
      return {
        status: BorrowStatus.BORROWED,
        dueDate: { gte: today },
      };

    case BorrowStatus.Overdue:
      return {
        status: BorrowStatus.BORROWED,
        dueDate: { lt: today },
      };

    default:
      return {};
  }
}
