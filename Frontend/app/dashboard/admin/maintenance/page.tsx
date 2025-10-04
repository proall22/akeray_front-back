"use client";

import { useState ,useEffect} from "react";
import {
	Wrench,
	Plus,
	Search,
	Filter,
	Eye,
	Edit,
	Clock,
	AlertTriangle,
	CheckCircle,
	User,
	MapPin,
	Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/dashboard-layout";

import Link from "next/link";

import api from "@/lib/api";
interface Property {
  id: string;

}

interface Unit {
  id: string;
 
}

interface MaintenanceRequest {
  id: string | number;
  title: string;
  description: string;
  category?: string | null;
  priority: "low" | "medium" | "high" | "emergency";
  status: "open" | "pending" | "completed" | "cancelled" | "in_progress";
  createdAt: string;

  tenant?: {
    id: number;
    firstname?: string;
    lastname?: string;
    email?: string;
    profileImage?: string;
  };

  property?: {
    id: number;
    name: string;
  };

  unit?: {
    id: number;
    name?: string;
	unitNumber :string;
  };

  assignedToId?: number;
  assignedTo?: {
    id: number;
    firstname?: string;
    lastname?: string;
  };

  landlord?: {
    id: number;
    firstname?: string;
    lastname?: string;
  };
}


interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
}


export default function AdminMaintenancePage(){
  const [maintenanceRequests, setMaintenanceRequests] = useState<MaintenanceRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshFlag, setRefreshFlag] = useState(false);
    const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
const [filterStatus, setFilterStatus] = useState<string | null>(null);
const [filterPriority, setFilterPriority] = useState<string | null>(null);
const [filterCategory, setFilterCategory] = useState<string | null>(null);
const [error, setError] = useState<string | null>(null);

const openRequests = maintenanceRequests.filter(r => r.status === "open");
const inProgressRequests = maintenanceRequests.filter(r => r.status === "pending");
const completedRequests = maintenanceRequests.filter(r => r.status === "completed");
const cancelledRequests = maintenanceRequests.filter(r => r.status === "cancelled");
const filteredRequests = maintenanceRequests.filter((req) => {
  const matchesSearch = searchTerm
    ? req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.description.toLowerCase().includes(searchTerm.toLowerCase())
    : true;

  const matchesStatus = filterStatus && filterStatus !== "all" ? req.status === filterStatus : true;
  const matchesPriority = filterPriority && filterPriority !== "all" ? req.priority === filterPriority : true;
  const matchesCategory = filterCategory && filterCategory !== "all" ? req.category === filterCategory : true;

  return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
});

const [isEditModalOpen, setIsEditModalOpen] = useState(false);
const [editingRequest, setEditingRequest] = useState<MaintenanceRequest | null>(null);
const [editedData, setEditedData] = useState<{
  title: string;
  description: string;
  category?: string | null;
  priority: "low" | "medium" | "high" | "emergency";
  status: string;
  assignedToId: number | null;
}>({
  title: "",
  description: "",
  category: null,
  priority: "low",
  status: "open",
  assignedToId: null,
});

function openEditModal(request: MaintenanceRequest) {
  setEditingRequest(request);
  setEditedData({
    title: request.title,
    description: request.description,
    category: request.category || null,
    priority: request.priority as any,
    status: request.status,
    assignedToId: request.assignedToId || null,
  });
  setIsEditModalOpen(true);
}

async function saveEdit() {
  if (!editingRequest) return;
  try {
    await api.put(`admin/maintenance/${editingRequest.id}`, editedData);
    setIsEditModalOpen(false);
    setEditingRequest(null);
    setRefreshFlag(f => !f); 
  } catch (error) {
   
  }
}

useEffect(() => {
  async function fetchMaintenanceRequests() {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<MaintenanceRequest[]>('admin/maintenance');

      const formattedRequests = response.data.map((request: MaintenanceRequest) => ({
        ...request,
        propertyId: request.property?.id ?? null,
        unitId: request.unit?.id ?? null,
      }));

      setMaintenanceRequests(formattedRequests);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load maintenance requests');
      setMaintenanceRequests([]);
    } finally {
      setLoading(false);
    }
  }

  fetchMaintenanceRequests();
}, [refreshFlag]);


  // Handle input change
  const onChange = (field: keyof MaintenanceRequest, value: any) => {
    setEditedData((prev) => ({ ...prev, [field]: value }));
  };



if (loading) {
  return (
    <div className="flex flex-col justify-center items-center h-64 space-y-4">
      <div className="w-7 h-7 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
        <div className="w-full h-full bg-white rounded-full m-1"></div>
      </div>
      <p className="text-blue-600 text-sm font-medium animate-pulse">
        <span className="animate-bounce">...</span>
      </p>
    </div>
  );
}
  if (error) return <div className="text-red-600">{error}</div>;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open": return "bg-red-100 text-red-800";
      case "in_progress": return "bg-yellow-100 text-yellow-800";
      case "completed": return "bg-emerald-100 text-emerald-800";
      case "cancelled": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      case "low": return "bg-emerald-100 text-emerald-800";
      default: return "bg-gray-100 text-gray-800";
    }
  }; 

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "open": return AlertTriangle;
      case "in_progress": return Clock;
      case "completed": return CheckCircle;
      default: return Clock;
    }
  };

  const getCategoryLabel = (category?: string | null) => {
    if (!category) return "Unspecified";
    switch (category.toLowerCase()) {
      case "plumbing": return "Plumbing";
      case "electrical": return "Electrical";
      case "hvac": return "HVAC";
      case "general": return "General";
      default: return category;
    }
  };
	return (
		<DashboardLayout>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-3xl font-poppins font-bold text-gray-900">
							Maintenance
						</h1>
						<p className="text-gray-600 mt-1">
							Manage maintenance requests and work orders
						</p>
					</div>
					{/* <Button asChild className="bg-[#4A90E2] hover:bg-[#2F80ED]">
						<Link href="/dashboard/admin/maintenance/new">
							<Plus className="h-4 w-4 mr-2" />
							New Request
						</Link>
					</Button> */}
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
					<Card>
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<AlertTriangle className="h-8 w-8 text-red-600" />
								<div>
									<p className="text-2xl font-bold">{openRequests.length}</p>
									<p className="text-sm text-gray-600">Open Requests</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card>
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<Clock className="h-8 w-8 text-yellow-600" />
								<div>
									<p className="text-2xl font-bold">{inProgressRequests.length}</p>
									<p className="text-sm text-gray-600">In Progress</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card>
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<CheckCircle className="h-8 w-8 text-green-600" />
								<div>
									<p className="text-2xl font-bold">{completedRequests.length}</p>
									<p className="text-sm text-gray-600">Completed</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card>
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<AlertTriangle className="h-8 w-8 text-orange-600" />
								<div>
									<p className="text-2xl font-bold">{cancelledRequests.length}</p>
									<p className="text-sm text-gray-600">High Priority</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				  {/* Search and Filter */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750" style={{ animationFillMode: "forwards" }}>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by title, description, or request ID..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex space-x-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="border-emerald-300 hover:bg-emerald-50 bg-transparent">
                    <Filter className="h-4 w-4 mr-2" />
                    Status: {filterStatus === "all" ? "All" : filterStatus}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setFilterStatus("all")}>All Status</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterStatus("open")}>Open</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterStatus("in_progress")}>In Progress</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterStatus("completed")}>Completed</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="border-blue-300 hover:bg-blue-50 bg-transparent">
                    <Filter className="h-4 w-4 mr-2" />
                    Priority: {filterPriority === "all" ? "All" : filterPriority}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by Priority</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setFilterPriority("all")}>All Priority</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterPriority("high")}>High</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterPriority("medium")}>Medium</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterPriority("low")}>Low</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

				{/* Maintenance Requests Table */}
				<Card>
					<CardHeader>
						<CardTitle>Maintenance Requests</CardTitle>
						<CardDescription>
							All maintenance requests with their current status and priority
						</CardDescription>
					</CardHeader>
					<CardContent>
<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Request-ID</TableHead>
      <TableHead>Title & Description</TableHead>
      <TableHead>Tenant(Req-By)</TableHead>
      <TableHead>Property & Unit</TableHead>
      <TableHead>Category</TableHead>
      <TableHead>Priority</TableHead>
      <TableHead>Status</TableHead>
      <TableHead>Submitted Date</TableHead>
      <TableHead>Assigned To</TableHead>
      <TableHead className="text-right">Actions</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    {maintenanceRequests.length === 0 ? (
      <TableRow>
        <TableCell colSpan={10} className="text-center py-4 text-gray-500">
          No maintenance requests found.
        </TableCell>
      </TableRow>
    ) : (
      maintenanceRequests.map((request) => {
        const StatusIcon = getStatusIcon(request.status);

        return (
          <TableRow key={request.id} className="hover:bg-gray-50">
            <TableCell>
              <span className="font-mono text-sm font-medium">REQ-{request.id}</span>
            </TableCell>

            <TableCell className="max-w-xs">
              <p className="font-medium text-sm">{request.title}</p>
              <p className="text-xs text-gray-500 truncate">{request.description}</p>
            </TableCell>

            <TableCell>
              {request.tenant ? (
                <div className="flex items-center space-x-3">
                  <Avatar className="h-8 w-8 border border-gray-300">
                    <AvatarImage
                      src={request.tenant.profileImage || "/images/default-avatar.png"}
                      alt="Tenant Avatar"
                    />
                    <AvatarFallback className="bg-gray-100 text-gray-600 font-medium">
                      {(
                        (request.tenant.firstname?.[0] ?? "") +
                        (request.tenant.lastname?.[0] ?? "")
                      ).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                      {request.tenant.firstname} {request.tenant.lastname}
                    </div>
                    <div className="text-xs text-gray-600 whitespace-nowrap">
                      ID: {request.tenant.id}
                    </div>
                  </div>
                </div>
              ) : (
                <span className="text-sm text-gray-500">No Tenant</span>
              )}
            </TableCell>

            <TableCell>
              <div className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                {request.property ? (
                  <>
                    {request.property.name} (ID: {request.property.id})
                  </>
                ) : (
                  "N/A"
                )}
              </div>
              {request.unit && (
                <div className="text-xs text-gray-600 whitespace-nowrap">
                  Unit: {request.unit.unitNumber} (ID: {request.unit.id})
                </div>
              )}
            </TableCell>

            <TableCell>
              <Badge variant="outline" className="text-xs">
                {getCategoryLabel(request.category)}
              </Badge>
            </TableCell>

            <TableCell>
              <Badge className={getPriorityColor(request.priority)}>
                {request.priority}
              </Badge>
            </TableCell>

            <TableCell>
              <div className="flex items-center space-x-2">
                <StatusIcon className="h-4 w-4" />
                <Badge className={getStatusColor(request.status)}>
                  {request.status.replace("_", " ")}
                </Badge>
              </div>
            </TableCell>

            <TableCell>
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span className="text-sm">
                  {request.createdAt && !isNaN(new Date(request.createdAt).getTime())
                    ? new Date(request.createdAt).toLocaleDateString()
                    : "Unspecified"}
                </span>
              </div>
            </TableCell>

            <TableCell>
              <span className="text-sm text-gray-900 whitespace-nowrap">
                {request.assignedTo
                  ? `${request.assignedTo.firstname} ${request.assignedTo.lastname}`
                  : "Unassigned"}
              </span>
              <br />
              <Badge
                className="
                  bg-gradient-to-r from-yellow-400 to-yellow-600
                  text-white text-sm py-1 px-3 rounded-full
                  shadow-md cursor-pointer
                  hover:from-blue-500 hover:to-blue-700
                  transition-colors duration-300
                  inline-block
                  whitespace-nowrap
                "
              >
                Owner-ID: {request.assignedToId}
              </Badge>
            </TableCell>

            <TableCell className="text-right flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openEditModal(request)}
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/dashboard/admin/maintenance/${request.id}`}>
                  <Eye className="h-4 w-4" />
                </Link>
              </Button>
            </TableCell>
          </TableRow>
        );
      })
    )}
  </TableBody>
</Table>

{/* Edit Modal */}

{isEditModalOpen && editingRequest && (
<div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
  <div className="bg-white rounded-lg p-6 w-full max-w-2xl shadow-lg max-h-[90vh] overflow-auto">
      <h2 className="text-lg font-semibold mb-4">Edit Maintenance Request</h2>

      <label className="block mb-2">
        Title:
        <input
          type="text"
          className="w-full border p-2 rounded"
          value={editedData.title}
          onChange={(e) => setEditedData({ ...editedData, title: e.target.value })}
        />
      </label>

      <label className="block mb-2">
        Description:
        <textarea
          className="w-full border p-2 rounded resize-none"
          rows={4}
          value={editedData.description}
          onChange={(e) => setEditedData({ ...editedData, description: e.target.value })}
        />
      </label>

      <label className="block mb-2">
        Category:
        <input
          type="text"
          className="w-full border p-2 rounded"
          value={editedData.category || ""}
          onChange={(e) => setEditedData({ ...editedData, category: e.target.value })}
        />
      </label>

      <label className="block mb-2">
        Priority:
        <select
          className="w-full border p-2 rounded"
          value={editedData.priority}
          onChange={(e) => setEditedData({ ...editedData, priority: e.target.value as any })}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="emergency">Emergency</option>
        </select>
      </label>

      <label className="block mb-2">
        Status:
        <select
          className="w-full border p-2 rounded"
          value={editedData.status}
          onChange={(e) => setEditedData({ ...editedData, status: e.target.value as any })}
        >
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </label>

      <label className="block mb-4">
        Assigned To (User ID):
        <input
          type="number"
          className="w-full border p-2 rounded"
          value={editedData.assignedToId ?? ""}
          onChange={(e) =>
            setEditedData({ ...editedData, assignedToId: Number(e.target.value) || null })
          }
        />
      </label>

      <div className="flex justify-end space-x-3">
        <button
          onClick={() => setIsEditModalOpen(false)}
          className="px-4 py-2 rounded bg-gray-300 hover:bg-gray-400"
        >
          Cancel
        </button>
<button
  onClick={() => {
    saveEdit()
      .then(() => {
        toast({
          title: "Success",
          description: "Maintenance request updated successfully!",
          variant: "default",
        });
        setIsEditModalOpen(false);
      })
      .catch(() => {
        toast({
          title: "Error",
          description: "Failed to update maintenance request.",
          variant: "destructive",
        });
      });
  }}
  className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
>
  Save
</button>


      </div>
    </div>
  </div>
)}


					</CardContent>
				</Card>

				{/* Empty State */}
				{filteredRequests.length === 0 && (
					<Card className="text-center py-12">
						<CardContent>
							<Wrench className="h-12 w-12 text-gray-400 mx-auto mb-4" />
							<h3 className="text-lg font-medium text-gray-900 mb-2">
								No maintenance requests found
							</h3>
							<p className="text-gray-600 mb-4">
								{searchTerm ||
								filterStatus !== "all" ||
								filterPriority !== "all" ||
								filterCategory !== "all"
									? "Try adjusting your search or filter criteria."
									: "No maintenance requests have been submitted yet."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
