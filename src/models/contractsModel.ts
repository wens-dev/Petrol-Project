import { execute, query } from "../db/pool";

export interface ContractRow {
  contract_id: number;
  title: string;
  partner_name: string;
  description: string | null;
  start_date: string;
  optional_end_date: string | null;
  status: string;
  submitted_by_employee_id: number;
  submitted_by_role_id: number;
  submitted_at: string;
  validated_by_employee_id: number | null;
  validated_by_role_id: number | null;
  validated_at: string | null;
  approved_by_employee_id: number | null;
  approved_by_role_id: number | null;
  approved_at: string | null;
}

export const createContract = async (input: {
  title: string;
  partnerName: string;
  description?: string | null;
  startDate: string;
  optionalEndDate?: string | null;
  status: string;
  submittedByEmployeeId: number;
  submittedByRoleId: number;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO contracts
      (title, partner_name, description, start_date, optional_end_date, status,
       submitted_by_employee_id, submitted_by_role_id)
     VALUES
      (:title, :partnerName, :description, :startDate, :optionalEndDate, :status,
       :submittedByEmployeeId, :submittedByRoleId)`,
    {
      title: input.title,
      partnerName: input.partnerName,
      description: input.description ?? null,
      startDate: input.startDate,
      optionalEndDate: input.optionalEndDate ?? null,
      status: input.status,
      submittedByEmployeeId: input.submittedByEmployeeId,
      submittedByRoleId: input.submittedByRoleId,
    }
  );
  return Number(result.insertId);
};

export const getContractById = async (
  contractId: number
): Promise<ContractRow | null> => {
  const rows = await query<ContractRow[]>(
    "SELECT * FROM contracts WHERE contract_id = :contractId",
    { contractId }
  );
  return rows[0] || null;
};

export const listContracts = async (status?: string): Promise<ContractRow[]> => {
  if (status) {
    return query<ContractRow[]>(
      "SELECT * FROM contracts WHERE status = :status ORDER BY contract_id DESC",
      { status }
    );
  }
  return query<ContractRow[]>(
    "SELECT * FROM contracts ORDER BY contract_id DESC"
  );
};

export const setContractValidated = async (input: {
  contractId: number;
  status: string;
  validatedByEmployeeId: number;
  validatedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE contracts
     SET status = :status,
         validated_by_employee_id = :validatedByEmployeeId,
         validated_by_role_id = :validatedByRoleId,
         validated_at = CURRENT_TIMESTAMP
     WHERE contract_id = :contractId`,
    {
      contractId: input.contractId,
      status: input.status,
      validatedByEmployeeId: input.validatedByEmployeeId,
      validatedByRoleId: input.validatedByRoleId,
    }
  );
};

export const setContractApproved = async (input: {
  contractId: number;
  status: string;
  approvedByEmployeeId: number;
  approvedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE contracts
     SET status = :status,
         approved_by_employee_id = :approvedByEmployeeId,
         approved_by_role_id = :approvedByRoleId,
         approved_at = CURRENT_TIMESTAMP
     WHERE contract_id = :contractId`,
    {
      contractId: input.contractId,
      status: input.status,
      approvedByEmployeeId: input.approvedByEmployeeId,
      approvedByRoleId: input.approvedByRoleId,
    }
  );
};
