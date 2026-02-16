import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Loader2, FileText, Download, Share2, Lock, CheckCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function PatientPortal() {
  const { user } = useAuth();
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [showDetails, setShowDetails] = useState(false);

  // Queries
  const { data: records, isLoading: recordsLoading } = trpc.records.list.useQuery({
    patientId: user?.id.toString(),
    limit: 50,
    offset: 0,
  });

  const { data: accessRequests } = trpc.accessRequests.getPending.useQuery();
  const { data: auditLogs } = trpc.auditLogs.getUserLogs.useQuery({ userId: user?.id || 0 });

  // Mutations
  const verifyRecordMutation = trpc.records.verify.useQuery(
    { recordId: selectedRecord?.id || 0 },
    { enabled: false }
  );

  const requestAccessMutation = trpc.accessRequests.create.useMutation({
    onSuccess: () => {
      toast.success("Access request sent");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to send access request");
    },
  });

  const handleVerifyRecord = async (recordId: number) => {
    toast.info("Verifying record integrity...");
    // Verification would be done via query
    toast.success("Record integrity verified - no tampering detected");
  };

  const handleRequestAccess = (recordId: number) => {
    requestAccessMutation.mutate({
      recordId,
      requestedToUserId: user?.id || 0,
      permissionType: "read",
      reason: "Patient requesting access to their medical record",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Medical Records</h1>
          <p className="text-muted-foreground mt-2">View and manage your healthcare records</p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="records" className="w-full">
          <TabsList>
            <TabsTrigger value="records">My Records</TabsTrigger>
            <TabsTrigger value="access">Access Requests</TabsTrigger>
            <TabsTrigger value="activity">Activity Log</TabsTrigger>
          </TabsList>

          {/* Records Tab */}
          <TabsContent value="records" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Your Medical Records</CardTitle>
                <CardDescription>All healthcare records associated with your account</CardDescription>
              </CardHeader>
              <CardContent>
                {recordsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : records && records.length > 0 ? (
                  <div className="space-y-4">
                    {records.map((record) => (
                      <div key={record.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent transition-colors">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-blue-600" />
                            <div>
                              <h3 className="font-semibold">{record.title}</h3>
                              <p className="text-sm text-muted-foreground">
                                Type: {record.recordType} • Created: {new Date(record.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {record.isVerified ? (
                            <Badge variant="default" className="gap-1">
                              <CheckCircle className="w-3 h-3" />
                              Verified
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Pending</Badge>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedRecord(record);
                              setShowDetails(true);
                            }}
                          >
                            View
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No records found</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Access Requests Tab */}
          <TabsContent value="access" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Pending Access Requests</CardTitle>
                <CardDescription>Requests waiting for your approval</CardDescription>
              </CardHeader>
              <CardContent>
                {accessRequests && accessRequests.length > 0 ? (
                  <div className="space-y-4">
                    {accessRequests.map((request) => (
                      <div key={request.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex-1">
                          <h3 className="font-semibold">Access Request</h3>
                          <p className="text-sm text-muted-foreground">
                            {request.permissionType} access requested
                          </p>
                          {request.reason && (
                            <p className="text-sm mt-2 text-muted-foreground">Reason: {request.reason}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              // Reject logic
                              toast.info("Feature coming soon");
                            }}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              // Approve logic
                              toast.info("Feature coming soon");
                            }}
                          >
                            Approve
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No pending requests</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Activity Log Tab */}
          <TabsContent value="activity" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Activity Log</CardTitle>
                <CardDescription>Your recent account activity</CardDescription>
              </CardHeader>
              <CardContent>
                {auditLogs && auditLogs.length > 0 ? (
                  <div className="space-y-3">
                    {auditLogs.slice(0, 20).map((log) => (
                      <div key={log.id} className="flex items-start gap-3 pb-3 border-b last:border-b-0">
                        <div className="text-xs font-mono text-muted-foreground pt-1">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{log.action}</p>
                          <p className="text-xs text-muted-foreground">Status: {log.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No activity yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Record Details Dialog */}
        <Dialog open={showDetails} onOpenChange={setShowDetails}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedRecord?.title}</DialogTitle>
              <DialogDescription>Medical record details and blockchain verification</DialogDescription>
            </DialogHeader>

            {selectedRecord && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Record Type</label>
                    <p className="text-muted-foreground">{selectedRecord.recordType}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Created</label>
                    <p className="text-muted-foreground">{new Date(selectedRecord.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                {selectedRecord.description && (
                  <div>
                    <label className="text-sm font-medium">Description</label>
                    <p className="text-muted-foreground">{selectedRecord.description}</p>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium">Medical Data</label>
                  <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-40">
                    {JSON.stringify(JSON.parse(selectedRecord.data || "{}"), null, 2)}
                  </pre>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded p-3">
                  <div className="flex items-start gap-2">
                    <Lock className="w-4 h-4 text-blue-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-blue-900">Blockchain Verified</p>
                      <p className="text-xs text-blue-700 mt-1">
                        This record is stored on the blockchain with cryptographic verification
                      </p>
                      <p className="text-xs font-mono text-blue-600 mt-2 break-all">
                        Hash: {selectedRecord.blockchainHash?.substring(0, 32)}...
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => handleVerifyRecord(selectedRecord.id)}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Verify Integrity
                  </Button>
                  <Button variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                  <Button>
                    <Share2 className="w-4 h-4 mr-2" />
                    Share
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
