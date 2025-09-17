export declare class MailService {
    private readonly transporter;
    private readonly logger;
    constructor();
    sendOtpEmail(to: string, otp: string): Promise<void>;
    sendReapplyPendingEmail(to: string, role: 'OWNER' | 'TENANT', reason?: string | null): Promise<void>;
    sendApprovalPendingEmail(to: string, role: 'OWNER' | 'TENANT'): Promise<void>;
    sendApprovalDecisionEmail(to: string, role: 'OWNER' | 'TENANT', decision: 'approved' | 'rejected'): Promise<void>;
    sendLoginAlertEmail(to: string, role: string, ipAddress?: string): Promise<void>;
}
