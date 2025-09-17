"use client"

import { useState, useEffect } from "react"
import { FileText, Search, Filter, Eye, Edit, Download, Calendar, Building, Clock, User , Plus} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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
  tenant: { id: string,profileImage?: string , firstname?:string ,lastname?:string }
  property: { id: number, name: string, avatar?: string }
  unit: {id:number, name: string,monthlyRent?: number; }
  startDate: string
  endDate: string
  rentAmount: number
   monthlyRent?: number;
  status: LeaseStatus;
}


type LeaseStatus = "active" | "pending" | "terminated" | "expired" | "expiring";

export default function AdminLeasesPage() {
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
const adminId = params.adminId;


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
const totalMonthly = filteredLeases.reduce(
  (sum, lease) => sum + (Number(lease.rentAmount) || 0),
  0
);


  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
              ውሎች / Leases
            </h1>
            <p className="text-gray-600 mt-1">ሁሉንም የክራይ ውሎች ያስተዳድሩ / Manage all rental lease agreements</p>
          </div>
          <Button
            asChild
            className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
          >
            <Link href="/dashboard/admin/leases/new">
              <Plus className="h-4 w-4 mr-2" />
              አዲስ ውል / New Lease
            </Link>
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <FileText className="h-8 w-8 text-emerald-600" />
                <div>
                  <p className="text-2xl font-bold">{activeLeases}</p>
                  <p className="text-sm text-gray-600">ንቁ ውሎች / Active Leases</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Clock className="h-8 w-8 text-yellow-600" />
                <div>
                  <p className="text-2xl font-bold">{expiringLeases}</p>
                  <p className="text-sm text-gray-600">ማብቂያ ውሎች / Expiring Soon</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Building className="h-8 w-8 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold">
                     {totalMonthly.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ብር / ETB

                  </p>
                  <p className="text-sm text-gray-600">ጠቅላላ ወርሃዊ ክራይ / Total Monthly Rent</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="በተከራይ፣ ንብረት ወይም ውል መለያ ይፈልጉ / Search by tenant, property, or lease ID..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Filter className="h-4 w-4 mr-2" />
                ሁኔታ / Status: {filterStatus === "all" ? "ሁሉም / All" : getStatusLabel(filterStatus)}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>በሁኔታ ማጣሪያ / Filter by Status</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setFilterStatus("all")}>ሁሉም ውሎች / All Leases</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterStatus("active")}>ንቁ / Active</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterStatus("expiring")}>ማብቂያ / Expiring</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterStatus("expired")}>ያበቃ / Expired</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Leases Table */}
        <Card>
          <CardHeader>
            <CardTitle>የውል ዝርዝር / Lease Records</CardTitle>
            <CardDescription>
              ሁሉም የክራይ ውሎች እና ሁኔታቸው / Complete list of all rental leases and their status
            </CardDescription>
          </CardHeader>
          <CardContent>
           <Table>
          <TableHeader>
            <TableRow>
              <TableHead>የውል መለያ / Lease ID</TableHead>
              <TableHead>ተከራይ / Tenant</TableHead>
              <TableHead>ንብረት እና ክፍል / Property & Unit</TableHead>
              <TableHead>የጀመረበት ቀን / Start Date</TableHead>
              <TableHead>የሚያበቃበት ቀን / End Date</TableHead>
              <TableHead>ወርሃዊ ክራይ / Monthly Rent</TableHead>
              <TableHead>ሁኔታ / Status</TableHead>
              <TableHead className="text-right">እርምጃዎች / Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLeases.map((lease) => (
              <TableRow key={lease.id}>
                <TableCell>
                  <span className="font-mono text-sm font-medium">{lease.id}</span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={lease.tenant.profileImage || "/placeholder.svg"} />
                      <AvatarFallback>
                        {[lease.tenant.firstname, lease.tenant.lastname]
                           .filter((name): name is string => typeof name === "string") 
                            .map((n) => n[0])
                            .join("")
                             .toUpperCase()}

                      </AvatarFallback>
                    </Avatar>
                      <span className="font-medium">
                      {lease.tenant.firstname} {lease.tenant.lastname} 
                      <br />
                       ID: {lease.tenant?.id ??   "N/A"}
                    </span>
                    
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium text-sm">{lease.property.name}</p>
                    <p className="text-xs text-gray-500">
  ክፍል / Unit ID:{" "}
  {lease.unit ? lease.unit.id : "Standalone Property"}
</p>

                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">{new Date(lease.startDate).toLocaleDateString()}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">{new Date(lease.endDate).toLocaleDateString()}</span>
                  </div>
                </TableCell>
               <TableCell>
  <span className="font-semibold">
    {lease.unit?.monthlyRent?.toLocaleString() ??
      lease.rentAmount?.toLocaleString() ??
      "0"} ብር
  </span>
</TableCell>

                <TableCell>
                  <Badge className={getStatusColor(lease.status)}>
                    {getStatusLabel(lease.status)}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end space-x-2">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/dashboard/admin/leases/${lease.id}`}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/dashboard/admin/leases/${lease.id}/edit`}>
                        <Edit className="h-4 w-4" />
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

        {/* Empty State */}
        {filteredLeases.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">ምንም ውሎች አልተገኙም / No leases found</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm || filterStatus !== "all"
                  ? "የፍለጋ ወይም የማጣሪያ መስፈርቶችዎን ማስተካከል ይሞክሩ / Try adjusting your search or filter criteria."
                  : "የመጀመሪያ ውልዎን በመጨመር ይጀምሩ / Get started by adding your first lease."}
              </p>
              {!searchTerm && filterStatus === "all" && (
                <Button asChild>
                  <Link href="/dashboard/admin/leases/new">
                    <Plus className="h-4 w-4 mr-2" />
                    አዲስ ውል / New Lease
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
