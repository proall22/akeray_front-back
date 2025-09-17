export type LeaseStatus = 'active' | 'pending' | 'terminated' | 'expired' | 'expiring';
export declare class UpdateLeaseDto {
    newStartDate?: string;
    newEndDate?: string;
    proposedRent?: number;
    proposedDeposit?: number;
    renewalReason?: string;
    specialRequests?: string;
    status?: LeaseStatus;
}
