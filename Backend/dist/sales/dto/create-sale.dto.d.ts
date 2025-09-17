export declare class CreateSaleDto {
    propertyId: number;
    unitId?: number;
    fullName: string;
    phone: string;
    email: string;
    occupation: string;
    monthlyIncome: string;
    downPayment: string;
    financingType?: string;
    bankName?: string;
    loanAmount?: string;
    intendedUse?: string;
    moveInDate?: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    emergencyContactRelation: string;
    additionalRequests?: string;
    agreeToTerms: boolean;
    salePrice: number;
    agreeToInspection: boolean;
    purchaseType?: string;
    status?: string;
    digitalSignature?: string;
    confirmDetails?: boolean;
    uploadedDocuments?: string[];
}
