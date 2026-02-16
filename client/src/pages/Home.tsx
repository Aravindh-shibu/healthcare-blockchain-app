import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { Link } from "wouter";
import { Shield, Users, FileText, Lock, Activity, Zap } from "lucide-react";

export default function Home() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-2xl w-full text-center">
          <div className="mb-8">
            <Shield className="w-16 h-16 text-blue-600 mx-auto mb-4" />
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Healthcare Blockchain</h1>
            <p className="text-xl text-gray-600 mb-2">Secure Medical Records Management</p>
            <p className="text-gray-500">Decentralized, immutable, and compliant healthcare data sharing</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Features</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-8">
              <div className="flex gap-3">
                <Lock className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-gray-900">Secure Access Control</h3>
                  <p className="text-sm text-gray-600">Role-based permissions with granular control</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Zap className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-gray-900">Blockchain Verified</h3>
                  <p className="text-sm text-gray-600">Immutable records with cryptographic hashing</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Activity className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-gray-900">Complete Audit Trail</h3>
                  <p className="text-sm text-gray-600">Track all access and modifications</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Users className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-gray-900">Multi-Organization</h3>
                  <p className="text-sm text-gray-600">Secure sharing between healthcare providers</p>
                </div>
              </div>
            </div>

            <a href={getLoginUrl()}>
              <Button size="lg" className="w-full bg-blue-600 hover:bg-blue-700">
                Sign In with Manus
              </Button>
            </a>
          </div>

          <p className="text-sm text-gray-500">
            This is a demonstration of blockchain technology for healthcare data management
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-blue-600" />
              <h1 className="text-3xl font-bold text-gray-900">Healthcare Blockchain</h1>
            </div>
            <div className="text-right">
              <p className="text-gray-600">Welcome, {user?.name || user?.email}</p>
              <p className="text-sm text-gray-500">Role: {user?.role || "User"}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Dashboard</h2>
          <p className="text-gray-600">Select a module to get started</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Provider Dashboard Card */}
          <Link href="/provider-dashboard">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader>
                <FileText className="w-8 h-8 text-blue-600 mb-2" />
                <CardTitle>Provider Dashboard</CardTitle>
                <CardDescription>Create and manage medical records</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  Upload new healthcare records, manage access permissions, and track record status.
                </p>
              </CardContent>
            </Card>
          </Link>

          {/* Patient Portal Card */}
          <Link href="/patient-portal">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader>
                <Users className="w-8 h-8 text-green-600 mb-2" />
                <CardTitle>Patient Portal</CardTitle>
                <CardDescription>View your medical records</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  Access your medical records, verify blockchain integrity, and manage access requests.
                </p>
              </CardContent>
            </Card>
          </Link>

          {/* Access Control Card */}
          <Link href="/access-control">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader>
                <Lock className="w-8 h-8 text-purple-600 mb-2" />
                <CardTitle>Access Control</CardTitle>
                <CardDescription>Manage permissions</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  Grant or revoke access to records, approve access requests, and manage permissions.
                </p>
              </CardContent>
            </Card>
          </Link>

          {/* Audit Logs Card */}
          <Link href="/audit-logs">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader>
                <Activity className="w-8 h-8 text-orange-600 mb-2" />
                <CardTitle>Audit Logs</CardTitle>
                <CardDescription>View system activity</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  Monitor all system activities, access attempts, and security events in real-time.
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Info Section */}
        <div className="mt-12 bg-white rounded-lg shadow p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">About This System</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Blockchain Technology</h4>
              <p className="text-gray-600 text-sm">
                This system uses blockchain simulation to demonstrate immutability and integrity verification of medical records. Each record is cryptographically hashed and linked in a chain structure.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Security & Compliance</h4>
              <p className="text-gray-600 text-sm">
                Role-based access control, comprehensive audit logging, and encrypted data storage ensure compliance with healthcare regulations like GDPR and HIPAA.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Multi-Organization Support</h4>
              <p className="text-gray-600 text-sm">
                Healthcare providers, laboratories, and clinics can securely share patient data with fine-grained permission controls and complete visibility.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Audit Trail</h4>
              <p className="text-gray-600 text-sm">
                Every action is logged including record creation, access grants, revocations, and unauthorized access attempts for complete accountability.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
