import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Loader2, Plus, Trash2, Lock, Unlock, Clock } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AccessControl() {
  const { user } = useAuth();
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isGranting, setIsGranting] = useState(false);
  const [grantData, setGrantData] = useState({
    recordId: 0,
    grantToUserId: "",
    permissionType: "read",
  });

  // Queries
  const { data: records, isLoading: recordsLoading, refetch: refetchRecords } = trpc.records.list.useQuery({
    limit: 50,
    offset: 0,
  });

  const { data: permissions, refetch: refetchPermissions } = selectedRecord
    ? trpc.permissions.list.useQuery({ recordId: selectedRecord.id })
    : { data: undefined, refetch: () => {} };

  const { data: accessRequests, refetch: refetchRequests } = trpc.accessRequests.getPending.useQuery();

  // Mutations
  const grantAccessMutation = trpc.permissions.grant.useMutation({
    onSuccess: () => {
      toast.success("Access granted successfully");
      setIsGranting(false);
      setGrantData({ recordId: 0, grantToUserId: "", permissionType: "read" });
      refetchPermissions();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to grant access");
    },
  });

  const revokeAccessMutation = trpc.permissions.revoke.useMutation({
    onSuccess: () => {
      toast.success("Access revoked successfully");
      refetchPermissions();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to revoke access");
    },
  });

  const approveRequestMutation = trpc.accessRequests.approve.useMutation({
    onSuccess: () => {
      toast.success("Access request approved");
      refetchRequests();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to approve request");
    },
  });

  const rejectRequestMutation = trpc.accessRequests.reject.useMutation({
    onSuccess: () => {
      toast.success("Access request rejected");
      refetchRequests();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to reject request");
    },
  });

  const handleGrantAccess = async () => {
    if (!grantData.grantToUserId) {
      toast.error("Please enter a user ID");
      return;
    }

    await grantAccessMutation.mutateAsync({
      recordId: selectedRecord.id,
      grantToUserId: parseInt(grantData.grantToUserId),
      permissionType: grantData.permissionType as "read" | "write" | "admin",
    });
  };

  const handleRevokeAccess = (userId: number) => {
    revokeAccessMutation.mutate({
      recordId: selectedRecord.id,
      revokeFromUserId: userId,
    });
  };

  const handleApproveRequest = (request: any) => {
    approveRequestMutation.mutate({
      requestId: request.id,
      recordId: request.recordId,
      grantedToUserId: request.requestedByUserId,
    });
  };

  const handleRejectRequest = (request: any) => {
    rejectRequestMutation.mutate({
      requestId: request.id,
      grantedToUserId: request.requestedByUserId,
      recordId: request.recordId,
    });
  };

  const getPermissionBadge = (permissionType: string) => {
    if (permissionType === "admin") return <Badge variant="destructive">Admin</Badge>;
    if (permissionType === "write") return <Badge variant="default">Write</Badge>;
    return <Badge variant="secondary">Read</Badge>;
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Access Control</h1>
          <p className="text-muted-foreground mt-2">Manage permissions and access requests</p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="permissions" className="w-full">
          <TabsList>
            <TabsTrigger value="permissions">Manage Permissions</TabsTrigger>
            <TabsTrigger value="requests">Access Requests</TabsTrigger>
          </TabsList>

          {/* Permissions Tab */}
          <TabsContent value="permissions" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Records List */}
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-base">Your Records</CardTitle>
                </CardHeader>
                <CardContent>
                  {recordsLoading ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    </div>
                  ) : records && records.length > 0 ? (
                    <div className="space-y-2">
                      {records.map((record) => (
                        <button
                          key={record.id}
                          onClick={() => setSelectedRecord(record)}
                          className={`w-full text-left p-2 rounded border transition-colors ${
                            selectedRecord?.id === record.id
                              ? "bg-blue-50 border-blue-300"
                              : "hover:bg-muted border-border"
                          }`}
                        >
                          <p className="font-medium text-sm truncate">{record.title}</p>
                          <p className="text-xs text-muted-foreground">Patient: {record.patientId}</p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No records found</p>
                  )}
                </CardContent>
              </Card>

              {/* Permissions Details */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">
                        {selectedRecord ? `Permissions for "${selectedRecord.title}"` : "Select a record"}
                      </CardTitle>
                      <CardDescription>Manage who has access to this record</CardDescription>
                    </div>
                    {selectedRecord && (
                      <Dialog open={isGranting} onOpenChange={setIsGranting}>
                        <DialogTrigger asChild>
                          <Button size="sm" className="gap-2">
                            <Plus className="w-4 h-4" />
                            Grant Access
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Grant Access</DialogTitle>
                            <DialogDescription>
                              Allow another user to access this record
                            </DialogDescription>
                          </DialogHeader>

                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="userId">User ID *</Label>
                              <Input
                                id="userId"
                                placeholder="Enter user ID"
                                value={grantData.grantToUserId}
                                onChange={(e) =>
                                  setGrantData({ ...grantData, grantToUserId: e.target.value })
                                }
                              />
                            </div>

                            <div>
                              <Label htmlFor="permType">Permission Type</Label>
                              <Select
                                value={grantData.permissionType}
                                onValueChange={(value) =>
                                  setGrantData({ ...grantData, permissionType: value })
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="read">Read Only</SelectItem>
                                  <SelectItem value="write">Read & Write</SelectItem>
                                  <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="flex gap-2 justify-end">
                              <Button
                                variant="outline"
                                onClick={() => setIsGranting(false)}
                              >
                                Cancel
                              </Button>
                              <Button
                                onClick={handleGrantAccess}
                                disabled={grantAccessMutation.isPending}
                              >
                                {grantAccessMutation.isPending ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Granting...
                                  </>
                                ) : (
                                  "Grant Access"
                                )}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedRecord ? (
                    permissions && permissions.length > 0 ? (
                      <div className="space-y-3">
                        {permissions.map((perm) => (
                          <div
                            key={perm.id}
                            className="flex items-center justify-between p-3 border rounded-lg"
                          >
                            <div className="flex-1">
                              <p className="font-medium">User #{perm.grantedToUserId}</p>
                              <p className="text-sm text-muted-foreground">
                                Granted on {new Date(perm.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {getPermissionBadge(perm.permissionType)}
                              {perm.expiresAt && (
                                <Badge variant="outline" className="gap-1">
                                  <Clock className="w-3 h-3" />
                                  Expires
                                </Badge>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRevokeAccess(perm.grantedToUserId)}
                                disabled={revokeAccessMutation.isPending}
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No permissions granted yet</p>
                    )
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      Select a record to view and manage permissions
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Access Requests Tab */}
          <TabsContent value="requests" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Pending Access Requests</CardTitle>
                <CardDescription>Requests from other users for access to your records</CardDescription>
              </CardHeader>
              <CardContent>
                {accessRequests && accessRequests.length > 0 ? (
                  <div className="space-y-4">
                    {accessRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex-1">
                          <h3 className="font-semibold">Access Request from User #{request.requestedByUserId}</h3>
                          <p className="text-sm text-muted-foreground">
                            Requesting {request.permissionType} access to record #{request.recordId}
                          </p>
                          {request.reason && (
                            <p className="text-sm mt-2 text-muted-foreground">
                              Reason: {request.reason}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            Requested on {new Date(request.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            onClick={() => handleRejectRequest(request)}
                            disabled={rejectRequestMutation.isPending}
                          >
                            Reject
                          </Button>
                          <Button
                            onClick={() => handleApproveRequest(request)}
                            disabled={approveRequestMutation.isPending}
                          >
                            {approveRequestMutation.isPending ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Approving...
                              </>
                            ) : (
                              "Approve"
                            )}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Unlock className="w-12 h-12 text-muted-foreground mx-auto mb-2 opacity-50" />
                    <p className="text-muted-foreground">No pending access requests</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
