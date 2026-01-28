import { ChangeRequestStatus } from "../types/status";
import { badRequest } from "../utils/errors";

const allowedTransitions: Record<string, string[]> = {
  [ChangeRequestStatus.SUBMITTED]: [
    ChangeRequestStatus.VALIDATED,
    ChangeRequestStatus.REJECTED,
    ChangeRequestStatus.CANCELLED,
    ChangeRequestStatus.DISPUTED,
  ],
  [ChangeRequestStatus.VALIDATED]: [
    ChangeRequestStatus.APPROVED,
    ChangeRequestStatus.REJECTED,
    ChangeRequestStatus.DISPUTED,
  ],
  [ChangeRequestStatus.APPROVED]: [],
  [ChangeRequestStatus.REJECTED]: [],
  [ChangeRequestStatus.CANCELLED]: [],
  [ChangeRequestStatus.DISPUTED]: [],
};

export const assertStatusTransition = (
  currentStatus: string,
  nextStatus: string
): void => {
  const allowed = allowedTransitions[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw badRequest(
      `Invalid status transition: ${currentStatus} -> ${nextStatus}`
    );
  }
};
