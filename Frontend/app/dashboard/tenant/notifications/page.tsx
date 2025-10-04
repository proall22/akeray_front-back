"use client";

import React, { useState, useEffect } from "react";
import {
  Bell,
  CreditCard,
  FileText,
  Wrench,
  MessageSquare,
  Mail,
  AlertCircle,
  Clock,
  Search,
  Filter,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link"  
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard-layout";
import axios from "axios";
import api from "@/lib/api"; 
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useRouter, useParams } from "next/navigation"; 

type Priority = "high" | "normal" | "low";
type Status = "read" | "unread";

type Notification = {
  id: string;
  title: string;
  message: string;
  type: "payment" | "maintenance" | "lease"; 
  status: Status;
  date: string;
  priority: Priority;
};

export default function TenantNotificationsPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
const [filterType, setFilterType] = useState<"all" | "payment" | "maintenance" | "lease">("all");
const [filterStatus, setFilterStatus] = useState<"all" | "read" | "unread">("all");


useEffect(() => {
  async function fetchNotifications() {
    setLoading(true);
    setError(null);

    try {
      const [paymentsRes, maintenanceRes, leaseRes] = await Promise.all([
        api.get<any[]>('/tenant/payments'),
        api.get<any[]>('/tenant/maintenance'),
        api.get<any[]>('/tenant/leases'),
      ]);

      const payments: Notification[] = paymentsRes.data.map((p) => ({
        id: `PAY-${p.id}`,
        title: `Payment ${p.status === "paid" ? "Confirmation" : "Due Reminder"}`,
        message:
          p.status === "paid"
            ? `Your rent payment of ${p.amount.toLocaleString()} ETB has been received.`
            : `Your rent payment of ${p.amount.toLocaleString()} ETB is due on ${new Date(
                p.dueDate
              ).toLocaleDateString()}.`,
        type: "payment",
        status: p.status === "paid" ? "read" : "unread",
        date: p.date || new Date().toISOString(),
        priority: p.status === "paid" ? "normal" : "high",
      }));

      const isValidPriority = (value: any): value is Priority =>
        ["high", "normal", "low"].includes(value);

      const maintenance: Notification[] = maintenanceRes.data.map((m) => ({
        id: `MTN-${m.id}`,
        title: "Maintenance Request Update",
        message:
          m.status === "completed"
            ? `Your request '${m.title}' has been completed.`
            : `Your request '${m.title}' is currently ${m.status}.`,
        type: "maintenance",
        status: m.status === "completed" ? "read" : "unread",
        date: m.updatedAt || new Date().toISOString(),
        priority: isValidPriority(m.priority) ? m.priority : "normal",
      }));

      const leases: Notification[] = leaseRes.data.map((l) => ({
        id: `LSE-${l.id}`,
        title: "Lease Renewal Notice",
        message: `Your lease agreement expires on ${new Date(
          l.endDate
        ).toLocaleDateString()}. Please contact us if you wish to renew.`,
        type: "lease",
        status: "unread",
        date: l.updatedAt || new Date().toISOString(),
        priority: "high",
      }));

      const allNotifications: Notification[] = [
        ...payments,
        ...maintenance,
        ...leases,
      ];

      allNotifications.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      setNotifications(allNotifications);
    } catch (err: unknown) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to load notifications"
      );
    } finally {
      setLoading(false);
    }
  }

  fetchNotifications();
}, []); 

const isThisWeek = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(now.getDate() - 7);
  return date >= sevenDaysAgo && date <= now;
};


const unreadCount = notifications.filter(n => n.status === "unread").length;
const highPriorityCount = notifications.filter(n => n.priority === "high").length;
const thisWeekCount = notifications.filter(n => isThisWeek(n.date)).length;

  const filteredNotifications = notifications.filter(notification => {
    const matchesSearch =
      notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notification.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notification.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || notification.type === filterType;
    const matchesStatus = filterStatus === "all" || notification.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });



  const getStatusColor = (status: string) => {
    switch (status) {
      case "read":
        return "bg-gray-100 text-gray-800";
      case "unread":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "payment":
        return "bg-emerald-100 text-emerald-800";
      case "maintenance":
        return "bg-orange-100 text-orange-800";
      case "lease":
        return "bg-purple-100 text-purple-800";
      case "general":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800";
      case "normal":
        return "bg-gray-100 text-gray-800";
      case "low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "payment":
        return CreditCard;
      case "maintenance":
        return Wrench;
      case "lease":
        return FileText;
      case "general":
        return Bell;
      default:
        return Bell;
    }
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
  if (error)
    return (
      <DashboardLayout>
        <div className="p-6 text-center text-red-600">{error}</div>
      </DashboardLayout>
    );

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="animate-in fade-in duration-1000">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
                Notifications
              </h1>
              <p className="text-lg text-gray-600">Stay updated with important messages and alerts</p>
              <p className="text-sm text-gray-500">Receive updates about payments, maintenance, and lease information</p>
            </div>
            {/* <Button className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300">
              <MessageSquare className="h-4 w-4 mr-2" />
              Mark All as Read
            </Button> */}
          </div>
        </div>

        {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
  {/* Total Notifications */}
  <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300" style={{ animationFillMode: "forwards" }}>
    <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-gray-600">Total Notifications</p>
            <p className="text-3xl font-bold text-gray-900">{notifications.length}</p>
          </div>
          <div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
            <Bell className="h-8 w-8 text-blue-600" />
          </div>
        </div>
      </CardContent>
    </Card>
  </div>

  {/* Unread Notifications */}
  <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450" style={{ animationFillMode: "forwards" }}>
    <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-gray-600">Unread</p>
            <p className="text-3xl font-bold text-gray-900">{unreadCount}</p>
          </div>
          <div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
            <Mail className="h-8 w-8 text-emerald-600" />
          </div>
        </div>
      </CardContent>
    </Card>
  </div>

  {/* High Priority Notifications */}
  <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600" style={{ animationFillMode: "forwards" }}>
    <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-red-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-gray-600">High Priority</p>
            <p className="text-3xl font-bold text-gray-900">{highPriorityCount}</p>
          </div>
          <div className="p-4 rounded-3xl bg-red-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
        </div>
      </CardContent>
    </Card>
  </div>

  {/* This Week's Notifications */}
  <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750" style={{ animationFillMode: "forwards" }}>
    <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-purple-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-gray-600">This Week</p>
            <p className="text-3xl font-bold text-gray-900">{thisWeekCount}</p>
          </div>
          <div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
            <Clock className="h-8 w-8 text-purple-600" />
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</div>


        {/* Search and Filter */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900" style={{ animationFillMode: "forwards" }}>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search notifications by title, message, or ID..."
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
                    Type: {filterType === "all" ? "All" : filterType}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setFilterType("all")}>All Types</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterType("payment")}>Payment</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterType("maintenance")}>Maintenance</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterType("lease")}>Lease</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="border-blue-300 hover:bg-blue-50 bg-transparent">
                    <Filter className="h-4 w-4 mr-2" />
                    Status: {filterStatus === "all" ? "All" : filterStatus}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setFilterStatus("all")}>All Status</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterStatus("unread")}>Unread</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterStatus("read")}>Read</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1100" style={{ animationFillMode: "forwards" }}>
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">Your Notifications</CardTitle>
              <CardDescription>
                All notifications and alerts related to your tenancy
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredNotifications.map((notification, index) => {
                  const TypeIcon = getTypeIcon(notification.type)
                  return (
                    <div
                      key={notification.id}
                      className={`flex items-start space-x-4 p-6 rounded-2xl transition-all duration-300 border group hover:shadow-lg ${
                        notification.status === "unread" 
                          ? "bg-gradient-to-r from-blue-50 to-emerald-50 border-blue-200" 
                          : "bg-white border-gray-100 hover:bg-gradient-to-r hover:from-gray-50 hover:to-blue-50"
                      }`}
                    >
                      <div className="flex-shrink-0 mt-1">
                        <div className={`p-3 rounded-2xl ${notification.status === "unread" ? "bg-blue-100" : "bg-gray-100"} group-hover:scale-110 transition-transform duration-300`}>
                          <TypeIcon className={`h-6 w-6 ${notification.status === "unread" ? "text-blue-600" : "text-gray-600"}`} />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className={`text-lg font-semibold ${notification.status === "unread" ? "text-gray-900" : "text-gray-700"}`}>
                            {notification.title}
                          </h3>
                          <div className="flex items-center space-x-2 ml-4">
                            <Badge className={getTypeColor(notification.type)}>
                              {notification.type}
                            </Badge>
                            <Badge className={getPriorityColor(notification.priority)}>
                              {notification.priority}
                            </Badge>
                            <Badge className={getStatusColor(notification.status)}>
                              {notification.status}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-gray-600 mb-3 leading-relaxed">
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-gray-500">
                            {new Date(notification.date).toLocaleString()}
                          </p>
 <Button
  variant="ghost"
  size="sm"
  className="text-blue-600 hover:text-blue-700 flex items-center"
>
  <Link
    href={
      notification.type === "payment"
        ? "/dashboard/tenant/payments"
        : notification.type === "lease"
        ? "/dashboard/tenant/lease"
        : "/dashboard/tenant/maintenance"
    }
    className="flex items-center"
  >
    <Eye className="h-4 w-4 mr-1" />
    View Details
  </Link>
</Button>


                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Empty State */}
        {filteredNotifications.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications found</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm || filterType !== "all" || filterStatus !== "all"
                  ? "Try adjusting your search or filter criteria."
                  : "You're all caught up! No new notifications."}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}