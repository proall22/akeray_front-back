"use client"

import { useState, useEffect } from "react"
import { FileText, Search, Filter, Eye, Download, Calendar, Building, Clock, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import DashboardLayout from "@/components/dashboard-layout"
import Link from "next/link"
import {useParams } from "next/navigation";
import axios from "axios"
import api from "@/lib/api";
import { UserIcon } from "@heroicons/react/24/solid";


interface Lease {
  id: number
  tenant: { id: string, profileImage:string , firstname?:string ,lastname?:string }
  property: { id:number, name: string ,totalUnits:number,monthlyRent:number;}
  unit: { name: string,id?:number,monthlyRent?: number, unitNumber:number;}
  startDate: string
  endDate: string
  rentAmount: number
   monthlyRent?: number;
  status: LeaseStatus;
}


type LeaseStatus = "active" | "pending" | "terminated" | "expired" | "expiring";

export default function OwnerLeasesPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
const [leases, setLeases] = useState<Lease[]>([])
const [error, setError] = useState<string | null>(null)
const [loading, setLoading] = useState(true)
const today = new Date();

const activeLeasesCount = leases.filter(lease => {
  if (!lease.startDate || !lease.endDate) return false;
  const start = new Date(lease.startDate);
  const end = new Date(lease.endDate);
  return start <= today && today <= end;
}).length;

const params = useParams();
const ownerId = params.ownerId;




useEffect(() => {
  const fetchLeases = async () => {
    try {
      setLoading(true);
      const response = await api.get<Lease[]>('/owner/leases'); 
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

function getStatusColor(status: LeaseStatus): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'expired':
      return 'bg-red-100 text-red-800';
    case 'terminated':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-200 text-gray-600';
  }
}
  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Active"
      case "expiring":
        return "Expiring Soon"
      case "expired":
        return "Expired"
      case "terminated":
        return "Terminated"
      default:
        return status
    }
  }

 const filteredLeases = leases.filter(lease => {
  const matchesSearch = !searchTerm || lease.id.toString().includes(searchTerm);
  const matchesStatus = filterStatus === "all" || lease.status === filterStatus;
  return matchesSearch && matchesStatus;
});

const activeLeases = filteredLeases.filter(l => l.status === "active").length;
const expiringLeases = filteredLeases.filter(l => l.status === "expiring").length;
const totalRevenue = filteredLeases.reduce((sum, lease) => sum + lease.rentAmount, 0);


  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="animate-in fade-in duration-1000">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
                Lease Agreements
              </h1>
              <p className="text-lg text-gray-600">Monitor all your rental lease agreements and tenant relationships</p>
              <p className="text-sm text-gray-500">Track lease terms, renewal dates, and rental income</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300" style={{ animationFillMode: "forwards" }}>
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
    <div className="space-y-3">
  <p className="text-sm font-semibold text-gray-600">Active Leases</p>
  <p className="text-3xl font-bold text-gray-900">{activeLeasesCount}</p>
</div>


                  <div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <FileText className="h-8 w-8 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450" style={{ animationFillMode: "forwards" }}>
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-yellow-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-600">Expiring Soon</p>
                    <p className="text-3xl font-bold text-gray-900">{expiringLeases}</p>
                  </div>
                  <div className="p-4 rounded-3xl bg-yellow-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Clock className="h-8 w-8 text-yellow-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600" style={{ animationFillMode: "forwards" }}>
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-600">Monthly Revenue</p>
                    <p className="text-3xl font-bold text-gray-900">{} 0 ETB</p>
                  </div>
                  <div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Building className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750" style={{ animationFillMode: "forwards" }}>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by tenant, property, or lease ID..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="border-emerald-300 hover:bg-emerald-50 bg-transparent">
                  <Filter className="h-4 w-4 mr-2" />
                  Status: {filterStatus === "all" ? "All" : getStatusLabel(filterStatus)}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setFilterStatus("all")}>All Leases</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus("active")}>Active</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus("expiring")}>Expiring Soon</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus("expired")}>Expired</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Leases Table */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900" style={{ animationFillMode: "forwards" }}>
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">Lease Records</CardTitle>
              <CardDescription>
                Complete list of all your rental leases and their current status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lease ID</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Property & Unit</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Monthly Rent</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLeases.map((lease) => (
                    <TableRow key={lease.id} className="hover:bg-gray-50">
                      <TableCell>
                       LSE-ID:  <span className="font-mono text-sm font-medium">{lease.id}</span>
                      </TableCell>
                      <TableCell>
     <div className="flex items-center space-x-3">
  <Avatar>
    <AvatarImage src={lease.tenant?.profileImage} />
     <AvatarFallback>
    <UserIcon className="w-6 h-6 text-gray-400" />
  </AvatarFallback>
    <AvatarFallback />
  </Avatar>

  <div>
    <span className="font-medium">
      {`${lease.tenant?.firstname ?? ''} ${lease.tenant?.lastname ?? ''}`}
    </span>
    <br />
    <span className="text-xs text-gray-500">
      ID: {lease.tenant?.id ?? '?'}
    </span>
  </div>
</div>


                      </TableCell>
               <TableCell>
  <div className="text-sm space-y-1">
    <p>
      <span className="font-semibold text-gray-700"></span>{" "}
      <span className="text-gray-900 font-medium">
        {lease.property?.name ?? "N/A"}
      </span>{" "}
      <span className="text-sm text-gray-500">
        (ID: {lease.property?.id ?? "N/A"})
      </span>
    </p>
 <p>
  <span className="font-semibold text-gray-700"></span>{" "}
  <span className="text-xs text-gray-500">
    {lease.unit
      ? `Unit Number: ${lease.unit.unitNumber} , Unit ID: ${lease.unit.id}`
      : "Standalone Home "}
  </span>
</p>

  </div>
</TableCell>

                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm">{ new Date(lease.startDate).toLocaleDateString()}</span>
                        </div>
                      </TableCell>
                     <TableCell>
                     <div className="flex flex-col space-y-1">  
                       <span className="font-medium text-gray-800">
                         {format(new Date(lease.endDate), "dd/MM/yyyy")}
                       </span>
                       {(() => {
                         const days = Math.ceil(
                           (new Date(lease.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                         );
                         const isExpired = days < 0;
                   
                         return (
                           <span
                             className={`inline-block w-fit px-2 py-0.5 rounded-md text-xs font-semibold ${
                               isExpired
                                 ? "bg-gray-100 text-gray-500"
                                 : "bg-red-100 text-yellow-600"
                             }`}
                           >
                             {isExpired
                               ? `${Math.abs(days)} day${Math.abs(days) !== 1 ? "s" : ""} ago`
                               : `${days} day${days !== 1 ? "s" : ""} left`}
                           </span>
                         );
                       })()}
                     </div>
                   </TableCell>
                   <TableCell>
  <span className="font-semibold">
    {(
      lease.property?.totalUnits === 0
        ? lease.property?.monthlyRent
        : lease.unit?.monthlyRent
    )?.toLocaleString() ?? 0}{" "}
    ETB
  </span>
</TableCell>

                      <TableCell>
<Badge className={getStatusColor(lease.status ?? "active")}>
  {getStatusLabel(lease.status ?? "active")}
</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/dashboard/owner/leases/${lease.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Empty State */}
        {filteredLeases.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No leases found</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm || filterStatus !== "all"
                  ? "Try adjusting your search or filter criteria."
                  : "No lease agreements available."}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}