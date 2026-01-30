import {
  createContract,
  getContractById,
  listContracts,
  setContractApproved,
  setContractValidated,
} from "../models/contractsModel";
import { getHighestRoleLevel } from "../models/rolesModel";
import { AuthContext } from "../types/auth";
import { PermissionCodes } from "../types/permissions";
import { ChangeRequestStatus } from "../types/status";
import { auditLog } from "./auditService";
import { badRequest, forbidden, notFound } from "../utils/errors";

const requirePermission = (context: AuthContext, permission: string) => {
  if (!context.permissions.includes(permission)) {
    throw forbidden("Missing permission");
  }
};

const getManagerAndOwnerLevels = async (): Promise<{
  managerLevel: number;
  ownerLevel: number;
}> => {
  const ownerLevel = await getHighestRoleLevel();
  const managerLevel = ownerLevel - 1;
  if (managerLevel <= 0) {
    throw badRequest("Invalid hierarchy configuration");
  }
  return { managerLevel, ownerLevel };
};

export const submitContract = async (input: {
  context: AuthContext;
  title: string;
  partnerName: string;
  description?: string | null;
  startDate: string;
  optionalEndDate?: string | null;
}): Promise<number> => {
  requirePermission(input.context, PermissionCodes.SUBMIT_CONTRACT);
  const { managerLevel } = await getManagerAndOwnerLevels();
  if (input.context.roleLevel !== managerLevel) {
    throw forbidden("Contracts must be submitted by a manager");
  }
  if (!input.title || !input.partnerName || !input.startDate) {
    throw badRequest("title, partnerName, and startDate are required");
  }

  const contractId = await createContract({
    title: input.title,
    partnerName: input.partnerName,
    description: input.description ?? null,
    startDate: input.startDate,
    optionalEndDate: input.optionalEndDate ?? null,
    status: ChangeRequestStatus.SUBMITTED,
    submittedByEmployeeId: input.context.employeeId,
    submittedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "contract_submitted",
    targetType: "contract",
    targetId: contractId,
    afterState: { status: ChangeRequestStatus.SUBMITTED },
  });

  return contractId;
};

export const validateContract = async (input: {
  context: AuthContext;
  contractId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.VALIDATE_CONTRACT);
  const contract = await getContractById(input.contractId);
  if (!contract) {
    throw notFound("Contract not found");
  }
  if (contract.submitted_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot validate own contract submission");
  }
  if (contract.status !== ChangeRequestStatus.SUBMITTED) {
    throw badRequest("Contract is not in submitted status");
  }

  const { ownerLevel } = await getManagerAndOwnerLevels();
  if (input.context.roleLevel !== ownerLevel) {
    throw forbidden("Contracts must be validated by the owner");
  }

  await setContractValidated({
    contractId: input.contractId,
    status: ChangeRequestStatus.VALIDATED,
    validatedByEmployeeId: input.context.employeeId,
    validatedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "contract_validated",
    targetType: "contract",
    targetId: input.contractId,
    afterState: { status: ChangeRequestStatus.VALIDATED },
  });
};

export const approveContract = async (input: {
  context: AuthContext;
  contractId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.APPROVE_CONTRACT);
  const contract = await getContractById(input.contractId);
  if (!contract) {
    throw notFound("Contract not found");
  }
  if (contract.submitted_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve own contract submission");
  }
  if (contract.validated_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve a contract you validated");
  }
  if (contract.status !== ChangeRequestStatus.VALIDATED) {
    throw badRequest("Contract must be validated before approval");
  }

  const { ownerLevel } = await getManagerAndOwnerLevels();
  if (input.context.roleLevel !== ownerLevel) {
    throw forbidden("Contracts must be approved by the owner");
  }

  await setContractApproved({
    contractId: input.contractId,
    status: ChangeRequestStatus.APPROVED,
    approvedByEmployeeId: input.context.employeeId,
    approvedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "contract_approved",
    targetType: "contract",
    targetId: input.contractId,
    afterState: { status: ChangeRequestStatus.APPROVED },
  });
};

export const listContractRecords = async (input: {
  context: AuthContext;
  status?: string;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_CONTRACTS);
  return listContracts(input.status);
};

export const getContractRecord = async (input: {
  context: AuthContext;
  contractId: number;
}): Promise<unknown> => {
  requirePermission(input.context, PermissionCodes.VIEW_CONTRACTS);
  const contract = await getContractById(input.contractId);
  if (!contract) {
    throw notFound("Contract not found");
  }
  return contract;
};
