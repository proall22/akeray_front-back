"use client";

import { useState } from "react";
import {
	Settings,
	Save,
	Bell,
	Mail,
	Smartphone,
	Shield,
	Database,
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import DashboardLayout from "@/components/dashboard-layout";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
	const [settings, setSettings] = useState({
		// General Settings
		systemName: "አከራይ PMS / Akeray PMS",
		systemEmail: "admin@akeray.et",
		systemPhone: "+251911234567",
		currency: "ETB",
		language: "am-en",
		timezone: "Africa/Addis_Ababa",

		// Notification Settings
		emailNotifications: true,
		smsNotifications: true,
		paymentReminders: true,
		maintenanceAlerts: true,
		leaseExpiryNotices: true,

		// SMS Settings
		smsProvider: "geez",
		smsApiKey: "your-geez-api-key",
		smsTemplate: "ውድ {tenant_name}, የክራይ ክፍያዎ {amount} ብር በ{due_date} ይጠበቃል።",

		// Email Settings
		smtpHost: "smtp.gmail.com",
		smtpPort: "587",
		smtpUsername: "admin@akeray.et",
		smtpPassword: "your-app-password",

		// Security Settings
		sessionTimeout: "30",
		passwordMinLength: "8",
		requireTwoFactor: false,
		allowMultipleSessions: true,

		// Backup Settings
		autoBackup: true,
		backupFrequency: "daily",
		backupRetention: "30",
	});

	const { toast } = useToast();

	const handleSave = () => {
		toast({
			title: "ቅንብሮች ተቀምጠዋል / Settings Saved",
			description:
				"የሲስተም ቅንብሮች በተሳካ ሁኔታ ተዘምነዋል / System settings have been updated successfully",
		});
	};

	return (
		<DashboardLayout>
			<div className="space-y-6 p-4 sm:p-6 bg-gray-50 min-h-screen">
				{/* Header */}
				<div className="flex items-center justify-between flex-col sm:flex-row gap-4">
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							የሲስተም ቅንብሮች / System Settings
						</h1>
						<p className="text-sm text-gray-500 mt-1">
							የሲስተም ውቅሮች እና ምርጫዎች ያስተዳድሩ / Manage system configurations and
							preferences
						</p>
					</div>
					<Button
						onClick={handleSave}
						className="bg-blue-600 hover:bg-blue-700 text-white transition-colors duration-200"
					>
						<Save className="h-4 w-4 mr-2" />
						ቅንብሮች ቀምጥ / Save Settings
					</Button>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
					{/* General Settings */}
					<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
						<CardHeader className="p-4">
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
								<Settings className="h-4 w-4 text-gray-600" />
								<span>አጠቃላይ ቅንብሮች / General Settings</span>
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								መሰረታዊ የሲስተም መረጃዎች / Basic system information
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4 space-y-3">
							<div className="space-y-2">
								<Label htmlFor="systemName" className="text-sm text-gray-700">
									የሲስተም ስም / System Name
								</Label>
								<Input
									id="systemName"
									value={settings.systemName}
									onChange={(e) =>
										setSettings({ ...settings, systemName: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="systemEmail" className="text-sm text-gray-700">
									የሲስተም ኢሜይል / System Email
								</Label>
								<Input
									id="systemEmail"
									type="email"
									value={settings.systemEmail}
									onChange={(e) =>
										setSettings({ ...settings, systemEmail: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="systemPhone" className="text-sm text-gray-700">
									የሲስተም ስልክ / System Phone
								</Label>
								<Input
									id="systemPhone"
									value={settings.systemPhone}
									onChange={(e) =>
										setSettings({ ...settings, systemPhone: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="currency" className="text-sm text-gray-700">
									ምንዛሬ / Currency
								</Label>
								<Select
									value={settings.currency}
									onValueChange={(value) =>
										setSettings({ ...settings, currency: value })
									}
									className="text-sm"
								>
									<SelectTrigger className="border-gray-300 focus:ring-0 focus:border-blue-500">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="ETB" className="text-sm">
											ኢትዮጵያ ብር (ETB)
										</SelectItem>
										<SelectItem value="USD" className="text-sm">
											US Dollar (USD)
										</SelectItem>
										<SelectItem value="EUR" className="text-sm">
											Euro (EUR)
										</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="language" className="text-sm text-gray-700">
									ቋንቋ / Language
								</Label>
								<Select
									value={settings.language}
									onValueChange={(value) =>
										setSettings({ ...settings, language: value })
									}
									className="text-sm"
								>
									<SelectTrigger className="border-gray-300 focus:ring-0 focus:border-blue-500">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="am-en" className="text-sm">
											አማርኛ-English
										</SelectItem>
										<SelectItem value="am" className="text-sm">
											አማርኛ
										</SelectItem>
										<SelectItem value="en" className="text-sm">
											English
										</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</CardContent>
					</Card>

					{/* Notification Settings */}
					<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
						<CardHeader className="p-4">
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
								<Bell className="h-4 w-4 text-gray-600" />
								<span>የማሳወቂያ ቅንብሮች / Notification Settings</span>
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								የማሳወቂያ ምርጫዎች ያስተዳድሩ / Manage notification preferences
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4 space-y-3">
							<div className="flex items-center justify-between">
								<div className="space-y-0.5">
									<Label className="text-sm text-gray-700">
										የኢሜይል ማሳወቂያዎች / Email Notifications
									</Label>
									<p className="text-xs text-gray-500">
										በኢሜይል ማሳወቂያዎችን ይላኩ / Send notifications via email
									</p>
								</div>
								<Switch
									checked={settings.emailNotifications}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, emailNotifications: checked })
									}
									className="data-[state=checked]:bg-blue-600"
								/>
							</div>
							<Separator className="bg-gray-200" />
							<div className="flex items-center justify-between">
								<div className="space-y-0.5">
									<Label className="text-sm text-gray-700">
										የSMS ማሳወቂያዎች / SMS Notifications
									</Label>
									<p className="text-xs text-gray-500">
										በSMS ማሳወቂያዎችን ይላኩ / Send notifications via SMS
									</p>
								</div>
								<Switch
									checked={settings.smsNotifications}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, smsNotifications: checked })
									}
									className="data-[state=checked]:bg-blue-600"
								/>
							</div>
							<Separator className="bg-gray-200" />
							<div className="flex items-center justify-between">
								<div className="space-y-0.5">
									<Label className="text-sm text-gray-700">
										የክፍያ ማስታወሻዎች / Payment Reminders
									</Label>
									<p className="text-xs text-gray-500">
										የክፍያ ማስታወሻዎችን በራስ-ሰር ይላኩ / Send automatic payment reminders
									</p>
								</div>
								<Switch
									checked={settings.paymentReminders}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, paymentReminders: checked })
									}
									className="data-[state=checked]:bg-blue-600"
								/>
							</div>
							<Separator className="bg-gray-200" />
							<div className="flex items-center justify-between">
								<div className="space-y-0.5">
									<Label className="text-sm text-gray-700">
										የጥገና ማንቂያዎች / Maintenance Alerts
									</Label>
									<p className="text-xs text-gray-500">
										የጥገና ጥያቄዎች ማንቂያዎችን ይላኩ / Send maintenance request alerts
									</p>
								</div>
								<Switch
									checked={settings.maintenanceAlerts}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, maintenanceAlerts: checked })
									}
									className="data-[state=checked]:bg-blue-600"
								/>
							</div>
							<Separator className="bg-gray-200" />
							<div className="flex items-center justify-between">
								<div className="space-y-0.5">
									<Label className="text-sm text-gray-700">
										የውል ማብቂያ ማሳወቂያዎች / Lease Expiry Notices
									</Label>
									<p className="text-xs text-gray-500">
										የውል ማብቂያ ማሳወቂያዎችን ይላኩ / Send lease expiry notifications
									</p>
								</div>
								<Switch
									checked={settings.leaseExpiryNotices}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, leaseExpiryNotices: checked })
									}
									className="data-[state=checked]:bg-blue-600"
								/>
							</div>
						</CardContent>
					</Card>

					{/* SMS Settings */}
					<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
						<CardHeader className="p-4">
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
								<Smartphone className="h-4 w-4 text-gray-600" />
								<span>የSMS ቅንብሮች / SMS Settings</span>
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								የSMS አገልግሎት ቅንብሮች / SMS service configuration
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4 space-y-3">
							<div className="space-y-2">
								<Label htmlFor="smsProvider" className="text-sm text-gray-700">
									የSMS አቅራቢ / SMS Provider
								</Label>
								<Select
									value={settings.smsProvider}
									onValueChange={(value) =>
										setSettings({ ...settings, smsProvider: value })
									}
									className="text-sm"
								>
									<SelectTrigger className="border-gray-300 focus:ring-0 focus:border-blue-500">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="geez" className="text-sm">
											Geez SMS
										</SelectItem>
										<SelectItem value="ethio-telecom" className="text-sm">
											Ethio Telecom
										</SelectItem>
										<SelectItem value="safaricom" className="text-sm">
											Safaricom
										</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="smsApiKey" className="text-sm text-gray-700">
									የAPI ቁልፍ / API Key
								</Label>
								<Input
									id="smsApiKey"
									type="password"
									value={settings.smsApiKey}
									onChange={(e) =>
										setSettings({ ...settings, smsApiKey: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="smsTemplate" className="text-sm text-gray-700">
									የSMS አብነት / SMS Template
								</Label>
								<Textarea
									id="smsTemplate"
									value={settings.smsTemplate}
									onChange={(e) =>
										setSettings({ ...settings, smsTemplate: e.target.value })
									}
									rows={3}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
								<p className="text-xs text-gray-500">
									ተለዋዋጮች:{" "}
									{"{tenant_name}, {amount}, {due_date}, {property_name}"}
								</p>
							</div>
						</CardContent>
					</Card>

					{/* Email Settings */}
					<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
						<CardHeader className="p-4">
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
								<Mail className="h-4 w-4 text-gray-600" />
								<span>የኢሜይል ቅንብሮች / Email Settings</span>
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								የSMTP ኢሜይል ቅንብሮች / SMTP email configuration
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4 space-y-3">
							<div className="space-y-2">
								<Label htmlFor="smtpHost" className="text-sm text-gray-700">
									SMTP አስተናጋጅ / SMTP Host
								</Label>
								<Input
									id="smtpHost"
									value={settings.smtpHost}
									onChange={(e) =>
										setSettings({ ...settings, smtpHost: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="smtpPort" className="text-sm text-gray-700">
									SMTP ወደብ / SMTP Port
								</Label>
								<Input
									id="smtpPort"
									value={settings.smtpPort}
									onChange={(e) =>
										setSettings({ ...settings, smtpPort: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="smtpUsername" className="text-sm text-gray-700">
									የተጠቃሚ ስም / Username
								</Label>
								<Input
									id="smtpUsername"
									value={settings.smtpUsername}
									onChange={(e) =>
										setSettings({ ...settings, smtpUsername: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="smtpPassword" className="text-sm text-gray-700">
									የይለፍ ቃል / Password
								</Label>
								<Input
									id="smtpPassword"
									type="password"
									value={settings.smtpPassword}
									onChange={(e) =>
										setSettings({ ...settings, smtpPassword: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
						</CardContent>
					</Card>

					{/* Security Settings */}
					<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
						<CardHeader className="p-4">
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
								<Shield className="h-4 w-4 text-gray-600" />
								<span>የደህንነት ቅንብሮች / Security Settings</span>
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								የሲስተም ደህንነት ውቅሮች / System security configurations
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4 space-y-3">
							<div className="space-y-2">
								<Label
									htmlFor="sessionTimeout"
									className="text-sm text-gray-700"
								>
									የክፍለ-ጊዜ ማብቂያ (ደቂቃዎች) / Session Timeout (minutes)
								</Label>
								<Input
									id="sessionTimeout"
									type="number"
									value={settings.sessionTimeout}
									onChange={(e) =>
										setSettings({ ...settings, sessionTimeout: e.target.value })
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="space-y-2">
								<Label
									htmlFor="passwordMinLength"
									className="text-sm text-gray-700"
								>
									ዝቅተኛ የይለፍ ቃል ርዝመት / Minimum Password Length
								</Label>
								<Input
									id="passwordMinLength"
									type="number"
									value={settings.passwordMinLength}
									onChange={(e) =>
										setSettings({
											...settings,
											passwordMinLength: e.target.value,
										})
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
							<div className="flex items-center justify-between">
								<div className="space-y-0.5">
									<Label className="text-sm text-gray-700">
										ሁለት-ደረጃ ማረጋገጫ / Two-Factor Authentication
									</Label>
									<p className="text-xs text-gray-500">
										ተጨማሪ ደህንነት ያስፈልጋል / Require additional security
									</p>
								</div>
								<Switch
									checked={settings.requireTwoFactor}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, requireTwoFactor: checked })
									}
									className="data-[state=checked]:bg-blue-600"
								/>
							</div>
							<Separator className="bg-gray-200" />
							<div className="flex items-center justify-between">
								<div className="space-y-0.5">
									<Label className="text-sm text-gray-700">
										ብዙ ክፍለ-ጊዜዎች / Multiple Sessions
									</Label>
									<p className="text-xs text-gray-500">
										ብዙ መሳሪያዎች ላይ መግባትን ይፍቀዱ / Allow login on multiple devices
									</p>
								</div>
								<Switch
									checked={settings.allowMultipleSessions}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, allowMultipleSessions: checked })
									}
									className="data-[state=checked]:bg-blue-600"
								/>
							</div>
						</CardContent>
					</Card>

					{/* Backup Settings */}
					<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
						<CardHeader className="p-4">
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
								<Database className="h-4 w-4 text-gray-600" />
								<span>የመጠባበቂያ ቅንብሮች / Backup Settings</span>
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								የውሂብ መጠባበቂያ ውቅሮች / Data backup configurations
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4 space-y-3">
							<div className="flex items-center justify-between">
								<div className="space-y-0.5">
									<Label className="text-sm text-gray-700">
										ራስ-ሰር መጠባበቂያ / Automatic Backup
									</Label>
									<p className="text-xs text-gray-500">
										ራስ-ሰር የውሂብ መጠባበቂያ ያንቁ / Enable automatic data backup
									</p>
								</div>
								<Switch
									checked={settings.autoBackup}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, autoBackup: checked })
									}
									className="data-[state=checked]:bg-blue-600"
								/>
							</div>
							<div className="space-y-2">
								<Label
									htmlFor="backupFrequency"
									className="text-sm text-gray-700"
								>
									የመጠባበቂያ ድግግሞሽ / Backup Frequency
								</Label>
								<Select
									value={settings.backupFrequency}
									onValueChange={(value) =>
										setSettings({ ...settings, backupFrequency: value })
									}
									className="text-sm"
								>
									<SelectTrigger className="border-gray-300 focus:ring-0 focus:border-blue-500">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="hourly" className="text-sm">
											በየሰዓቱ / Hourly
										</SelectItem>
										<SelectItem value="daily" className="text-sm">
											በየቀኑ / Daily
										</SelectItem>
										<SelectItem value="weekly" className="text-sm">
											በየሳምንቱ / Weekly
										</SelectItem>
										<SelectItem value="monthly" className="text-sm">
											በየወሩ / Monthly
										</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label
									htmlFor="backupRetention"
									className="text-sm text-gray-700"
								>
									የመጠባበቂያ ማቆያ (ቀናት) / Backup Retention (days)
								</Label>
								<Input
									id="backupRetention"
									type="number"
									value={settings.backupRetention}
									onChange={(e) =>
										setSettings({
											...settings,
											backupRetention: e.target.value,
										})
									}
									className="text-sm border-gray-300 focus:border-blue-500"
								/>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Action Buttons */}
				<div className="flex justify-end space-x-4 p-4 bg-white">
					<Button
						variant="outline"
						className="border-gray-300 hover:bg-gray-100 text-gray-700 transition-colors duration-200"
					>
						ተመለስ / Reset
					</Button>
					<Button
						onClick={handleSave}
						className="bg-blue-600 hover:bg-blue-700 text-white transition-colors duration-200"
					>
						<Save className="h-4 w-4 mr-2" />
						ቅንብሮች ቀምጥ / Save Settings
					</Button>
				</div>
			</div>
		</DashboardLayout>
	);
}
