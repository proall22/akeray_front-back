
"use client";

import { useState ,useEffect} from "react";
import {
	ArrowLeft,
	Save,
	Wrench,
	User,
	Building,
	AlertTriangle,
	Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api"; 

type Tenant= {
  id: number; 
  firstname: string;
  lastname: string;
  leases?:Lease;

};
interface Lease {
  id: number
  tenant: { id: string,avatar?: string , firstname?:string ,lastname?:string }
  property: { id: number, name: string, avatar?: string }
  unit: {id:number, unitNumber:string,name: string,monthlyRent?: number; }
  startDate: string
}



export default function NewMaintenanceRequestPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<Date>();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    priority: "",
    tenantId: "",
    propertyId: "",
    unitNumber: "",
    assignedTo: "",
    estimatedCost: "",
    urgency: "",
    accessInstructions: "",
    notes: "",
  });

  const [tenants, setTenants] = useState<Array<any>>([]);
  const [leases, setLeases] = useState<Lease[]>([]) 
  const [technicians, setTechnicians] = useState<Array<any>>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);
   const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();

useEffect(() => {
  async function fetchTenants() {
    setLoading(true);
    setError(null);

    try {
      const res = await api.get("/admin/tenant"); 
      const data = res.data as Tenant[]; 
      setTenants(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  fetchTenants();
}, []);
useEffect(() => {
  const fetchLeases = async () => {
    try {
      setLoading(true);
      const response = await api.get<Lease[]>('admin/leases'); 
      setLeases(response.data);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to fetch leases");
      setLeases([]); 
    } finally {
      setLoading(false);
    }
  };

  fetchLeases();
}, []); 
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await api.post("/maintenance", formData);
      toast({
        title: "የጥገና ጥያቄ ተፈጠረ / Maintenance Request Created",
        description: "New maintenance request has been created and assigned",
      });
      router.push("/dashboard/admin/maintenance");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create maintenance request",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleTenantChange = (tenantId: string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (tenant) {
      setFormData((prev) => ({
        ...prev,
        tenantId,
        propertyId: tenant.property?.id ?? "",
        unitNumber: tenant.unit?.unitNumber ?? "",
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        tenantId,
        propertyId: "",
        unitNumber: "",
      }));
    }
  };

  const selectedTenant = tenants.find((t) => t.id === formData.tenantId);

  return (
		<DashboardLayout>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex items-center justify-between">
					<div className="flex items-center space-x-4">
						<Button variant="outline" size="sm" asChild>
							<Link href="/dashboard/admin/maintenance">
								<ArrowLeft className="h-4 w-4 mr-2" />
								ተመለስ / Back
							</Link>
						</Button>
						<div>
							<h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
								አዲስ የጥገና ጥያቄ / New Maintenance Request
							</h1>
							<p className="text-gray-600 mt-1">
								አዲስ የጥገና ጥያቄ ይፍጠሩ / Create a new maintenance request
							</p>
						</div>
					</div>
				</div>

				<form onSubmit={handleSubmit} className="space-y-6">
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
						{/* Request Details */}
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<Wrench className="h-5 w-5 text-emerald-600" />
									<span>የጥያቄ ዝርዝር / Request Details</span>
								</CardTitle>
								<CardDescription>
									የጥገና ጥያቄ መረጃ / Maintenance request information
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<div className="space-y-2">
									<Label htmlFor="title">ርዕስ / Title *</Label>
									<Input
										id="title"
										value={formData.title}
										onChange={(e) => handleInputChange("title", e.target.value)}
										placeholder="e.g., Leaking faucet in kitchen"
										required
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="description">መግለጫ / Description *</Label>
									<Textarea
										id="description"
										value={formData.description}
										onChange={(e) =>
											handleInputChange("description", e.target.value)
										}
										placeholder="Detailed description of the maintenance issue..."
										rows={4}
										required
									/>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label htmlFor="category">ምድብ / Category *</Label>
										<Select
											value={formData.category}
											onValueChange={(value) =>
												handleInputChange("category", value)
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Select category" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="plumbing">ቧንቧ / Plumbing</SelectItem>
												<SelectItem value="electrical">
													ኤሌክትሪክ / Electrical
												</SelectItem>
												<SelectItem value="hvac">HVAC</SelectItem>
												<SelectItem value="general">አጠቃላይ / General</SelectItem>
												<SelectItem value="appliance">
													መሳሪያዎች / Appliances
												</SelectItem>
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-2">
										<Label htmlFor="priority">ቅድሚያ / Priority *</Label>
										<Select
											value={formData.priority}
											onValueChange={(value) =>
												handleInputChange("priority", value)
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Select priority" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="low">ዝቅተኛ / Low</SelectItem>
												<SelectItem value="medium">መካከለኛ / Medium</SelectItem>
												<SelectItem value="high">ከፍተኛ / High</SelectItem>
												<SelectItem value="emergency">
													አደጋ / Emergency
												</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Location & Assignment */}
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<Building className="h-5 w-5 text-blue-600" />
									<span>አካባቢ እና ምደባ / Location & Assignment</span>
								</CardTitle>
								<CardDescription>
									ቦታ እና ተጠሪ ሰው / Location and responsible person
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
<div className="space-y-2">
  <Label htmlFor="tenantId">ተከራይ / Tenant</Label>
  <Select
    value={formData.tenantId}
    onValueChange={(value) => {
      const tenant = tenants.find(t => t.id.toString() === value);
      if (tenant) {
        setFormData(prev => ({
          ...prev,
          tenantId: tenant.id,
          propertyId: tenant.lease?.property?.id?.toString() || "",
          unitNumber: tenant.lease?.unit?.id?.toString() || "",
        }));
      }
    }}
  >
    <SelectTrigger>
      <SelectValue placeholder="Select tenant (optional)" />
    </SelectTrigger>
    <SelectContent>
      {tenants.map((tenant) => (
        <SelectItem key={tenant.id} value={tenant.id.toString()}>
          <div className="flex flex-col">
            <span>{tenant.firstname} {tenant.lastname}</span>
            <span className="text-xs text-gray-500">
              {tenant.lease 
                ? `Property ID: ${tenant.lease.property.id} - Unit ID: ${tenant.lease.unit.id}` 
                : "No property/unit info"}
            </span>
          </div>
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
</div>





								{selectedTenant && (
									<div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
										<div className="grid grid-cols-2 gap-4 text-sm">
											<div>
												<p className="font-medium text-gray-700">
													ንብረት / Property:
												</p>
												<p className="text-gray-600">
													{selectedTenant.property}
												</p>
											</div>
											<div>
												<p className="font-medium text-gray-700">ክፍል / Unit:</p>
												<p className="text-gray-600">{selectedTenant.unit}</p>
											</div>
										</div>
									</div>
								)}

								<div className="space-y-2">
									<Label htmlFor="assignedTo">ተመድቦ / Assigned To</Label>
									<Select
										value={formData.assignedTo}
										onValueChange={(value) =>
											handleInputChange("assignedTo", value)
										}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select technician" />
										</SelectTrigger>
										<SelectContent>
											{technicians.map((tech) => (
												<SelectItem key={tech.id} value={tech.id}>
													<div className="flex flex-col">
														<span>{tech.name}</span>
														<span className="text-xs text-gray-500">
															{tech.specialty}
														</span>
													</div>
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>

								<div className="space-y-2">
									<Label>የታቀደ ቀን / Scheduled Date</Label>
									<Popover>
										<PopoverTrigger asChild>
											<Button
												variant="outline"
												className="w-full justify-start text-left font-normal"
											>
												<Calendar className="mr-2 h-4 w-4" />
												{scheduledDate
													? format(scheduledDate, "PPP")
													: "Pick a date"}
											</Button>
										</PopoverTrigger>
										<PopoverContent className="w-auto p-0">
											<CalendarComponent
												mode="single"
												selected={scheduledDate}
												onSelect={setScheduledDate}
												initialFocus
											/>
										</PopoverContent>
									</Popover>
								</div>

								<div className="space-y-2">
									<Label htmlFor="estimatedCost">
										የተገመተ ወጪ / Estimated Cost (ETB)
									</Label>
									<Input
										id="estimatedCost"
										type="number"
										value={formData.estimatedCost}
										onChange={(e) =>
											handleInputChange("estimatedCost", e.target.value)
										}
										placeholder="500"
									/>
								</div>
							</CardContent>
						</Card>

						{/* Additional Information */}
						<Card className="lg:col-span-2">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<AlertTriangle className="h-5 w-5 text-orange-600" />
									<span>ተጨማሪ መረጃ / Additional Information</span>
								</CardTitle>
								<CardDescription>
									የመዳረሻ መመሪያዎች እና ማስታወሻዎች / Access instructions and notes
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<div className="space-y-2">
									<Label htmlFor="accessInstructions">
										የመዳረሻ መመሪያዎች / Access Instructions
									</Label>
									<Textarea
										id="accessInstructions"
										value={formData.accessInstructions}
										onChange={(e) =>
											handleInputChange("accessInstructions", e.target.value)
										}
										placeholder="Instructions for accessing the property or unit..."
										rows={3}
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="notes">ማስታወሻዎች / Notes</Label>
									<Textarea
										id="notes"
										value={formData.notes}
										onChange={(e) => handleInputChange("notes", e.target.value)}
										placeholder="Additional notes about the maintenance request..."
										rows={3}
									/>
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Action Buttons */}
					<div className="flex justify-end space-x-4">
						<Button variant="outline" type="button" asChild>
							<Link href="/dashboard/admin/maintenance">ተወው / Cancel</Link>
						</Button>
						<Button
							type="submit"
							className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
							disabled={isLoading}
						>
							{isLoading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
									<span>በመፍጠር ላይ... / Creating...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Save className="h-4 w-4" />
									<span>ጥያቄ ፍጠር / Create Request</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
