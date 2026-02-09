"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { ChevronDown, Upload, X, FileText, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PhoneInput } from "@/components/ui/phone-input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Langauges, Voices, Prompts, Models } from "@/lib/interfaces";
import { fetchFormData } from "@/lib/api";
import { toast } from "sonner";

interface UploadedFile {
  name: string;
  size: number;
  file: File;
  status: "pending" | "uploading" | "success" | "error";
  attachmentId?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function CollapsibleSection({
  title,
  description,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  description: string;
  badge?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer select-none">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div>
                  <CardTitle className="text-base">{title}</CardTitle>
                  <CardDescription className="mt-1">
                    {description}
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {badge !== undefined && badge > 0 && (
                  <Badge variant="destructive">{badge} required</Badge>
                )}
                <ChevronDown
                  className={`h-5 w-5 text-muted-foreground transition-transform duration-200 ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Separator />
          <CardContent className="pt-6">{children}</CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

export interface AgentFormInitialData {
  agentName?: string;
  description?: string;
  callType?: string;
  language?: string;
  voice?: string;
  prompt?: string;
  model?: string;
  latency?: number;
  speed?: number;
  callScript?: string;
  serviceDescription?: string;
}

interface AgentFormProps {
  mode: "create" | "edit";
  initialData?: AgentFormInitialData;
}

export function AgentForm({ mode, initialData }: AgentFormProps) {
  // Form state — initialized from initialData when provided
  const [agentName, setAgentName] = useState(initialData?.agentName ?? "");
  const [callType, setCallType] = useState(initialData?.callType ?? "");

  const [language, setLanguage] = useState(initialData?.language ?? "");
  const [voice, setVoice] = useState(initialData?.voice ?? "");
  const [prompt, setPrompt] = useState(initialData?.prompt ?? "");
  const [model, setModel] = useState(initialData?.model ?? "");

  const [latency, setLatency] = useState([initialData?.latency ?? 0.5]);
  const [speed, setSpeed] = useState([initialData?.speed ?? 110]);
  const [description, setDescription] = useState(
    initialData?.description ?? "",
  );

  // Call Script
  const [callScript, setCallScript] = useState(initialData?.callScript ?? "");

  // Service/Product Description
  const [serviceDescription, setServiceDescription] = useState(
    initialData?.serviceDescription ?? "",
  );

  // Reference Data
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Test Call
  const [testFirstName, setTestFirstName] = useState("");
  const [testLastName, setTestLastName] = useState("");
  const [testGender, setTestGender] = useState("");
  const [testPhone, setTestPhone] = useState("");

  const [languages, setLanguages] = useState<Langauges[]>([]);
  const [voices, setVoices] = useState<Voices[]>([]);
  const [prompts, setPrompts] = useState<Prompts[]>([]);
  const [models, setModels] = useState<Models[]>([]);
  const [agentId, setAgentId] = useState<string | null>(null);

  const [formChanged, setFormChanged] = useState(false);
  const [callStatus, setCallStatus] = useState<string | null>(null);
  const [isMakingTestCall, setIsMakingTestCall] = useState(false);
  const [isSavingAgent, setIsSavingAgent] = useState(false);

  //Improve UI (Error & Loading)
  const [dropDownLoading, setDropDownLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [testCallFields, setTestCallFields] = useState<Record<string, string>>(
    {},
  );

  //Dropdown lists
  useEffect(() => {
    const getBasicSettingsData = async () => {
      try {
        setDropDownLoading(true);

        const [languages, voices, models, prompts] = await Promise.all([
          fetchFormData<Langauges[]>("languages"),
          fetchFormData<Voices[]>("voices"),
          fetchFormData<Models[]>("models"),
          fetchFormData<Prompts[]>("prompts"),
        ]);

        setLanguages(languages);
        setVoices(voices);
        setPrompts(prompts);
        setModels(models);
      } catch (error) {
        console.log("Failed to load data", error);
      } finally {
        setDropDownLoading(false);
      }
    };

    getBasicSettingsData();
  }, []);

  //unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (formChanged) {
        e.preventDefault();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [formChanged]);

  // Badge counts for required fields
  const basicSettingsMissing = [
    agentName,
    callType,
    language,
    voice,
    prompt,
    model,
  ].filter((v) => !v).length;

  // File upload handlers
  const ACCEPTED_TYPES = [
    ".pdf",
    ".doc",
    ".docx",
    ".txt",
    ".csv",
    ".xlsx",
    ".xls",
  ];

  const updateFileStatus = (index: number, status: UploadedFile["status"]) => {
    setUploadedFiles((prev) =>
      prev.map((file, i) => (i === index ? { ...file, status } : file)),
    );
  };

  const updateFileSuccess = (index: number, attachmentId: string) => {
    setUploadedFiles((prev) =>
      prev.map((file, i) =>
        i === index ? { ...file, status: "success", attachmentId } : file,
      ),
    );
  };

  const uploadFile = async (fileObj: UploadedFile, index: number) => {
    try {
      updateFileStatus(index, "uploading");

      //step-1: Request Signed URL
      const signedRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/attachments/upload-url`,
        {
          method: "POST",
        },
      );

      if (!signedRes.ok) {
        throw new Error("Failed to get signed url!");
      }

      const { key, signedUrl } = await signedRes.json();

      //step-2: upload the file to the signed url
      const uploadRes = await fetch(signedUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream" },
        body: fileObj.file,
      });

      if (!uploadRes.ok) {
        throw new Error("Uploading Failed");
      }

      //step-3: Register the attachement
      const registerRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/attachments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            key,
            fileName: fileObj.name,
            fileSize: fileObj.size,
            mimeType: fileObj.file.type,
          }),
        },
      );

      if (!registerRes.ok) {
        throw new Error("Failed to register attachment");
      }

      const attachement = await registerRes.json();

      updateFileSuccess(index, attachement.id);
    } catch (error) {
      console.log(error);
      updateFileStatus(index, "error");
    }
  };

  const validateAgentForm = () => {
    const newErrors: Record<string, string> = {};

    if (!agentName.trim()) {
      newErrors.agentName = "Agent name is required";
    }

    if (!callType) {
      newErrors.callType = "Call type is required";
    }

    if (!language) {
      newErrors.language = "Language is required";
    }

    if (!voice) {
      newErrors.voice = "Voice is required";
    }

    if (!prompt) {
      newErrors.prompt = "Prompt is required";
    }

    if (!model) {
      newErrors.model = "Model is required";
    }

    setFieldErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateTestCall = () => {
    const newErrors: Record<string, string> = {};

    if (!testPhone) {
      newErrors.testPhone = "Phone Number is required";
    }

    setTestCallFields(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return;

      const newFiles: UploadedFile[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = "." + file.name.split(".").pop()?.toLowerCase();
        if (ACCEPTED_TYPES.includes(ext)) {
          newFiles.push({
            name: file.name,
            size: file.size,
            file,
            status: "pending",
          });
        }
      }

      setUploadedFiles((prev) => {
        const updated = [...prev, ...newFiles];

        newFiles.forEach((file, index) => {
          uploadFile(file, prev.length + index);
        });

        return updated;
      });
    },

    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const handleSaveAgent = async () => {
    try {
      const isValid = validateAgentForm();

      if (!isValid) {
        toast.error("Please fill in all the required fields", {
          duration: 3000,
        });
        return;
      }

      const payload = {
        agentName,
        description,
        callType,
        language,
        voice,
        prompt,
        model,
        latency,
        speed,
        callScript,
        serviceDescription,
        attachments: uploadedFiles
          .filter((f) => f.attachmentId)
          .map((f) => f.attachmentId),
      };

      setIsSavingAgent(true);
      const method = agentId ? "PUT" : "POST";
      const url = agentId
        ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/agents/${agentId}`
        : `${process.env.NEXT_PUBLIC_API_BASE_URL}/agents`;

      const res = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to save agent");
      }

      const data = await res.json();

      const newAgentId = agentId ?? data.id;

      if (!agentId) {
        setAgentId(data.id);
      }
      console.log(data, data.id);

      toast.success("Agent has been created successfully!", {
        duration: 4000,
      });
      setFormChanged(false);

      return newAgentId;
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Something went wrong");
      }
    } finally {
      setIsSavingAgent(false);
    }
  };

  const handleTestCall = async () => {
    try {
      const isValid = validateTestCall();

      if (!isValid) {
        toast.error("Please fill in all the required fields", {
          duration: 3000,
        });
        return;
      }

      setIsMakingTestCall(true);
      let currentAgentId = agentId;

      if (!agentId || formChanged) {
        const savedAgentId = await handleSaveAgent();
        if (!savedAgentId) {
          toast.error("Cannot make test call! agent must be saved first");
          return;
        }

        currentAgentId = savedAgentId;
        setFormChanged(false);
      }

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/agents/${currentAgentId}/test-call`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstName: testFirstName,
            lastName: testLastName,
            gender: testGender,
            phoneNumber: testPhone,
          }),
        },
      );

      if (!res.ok) {
        throw new Error("Failed to start test call");
      }

      const data = await res.json();
      console.log(data);
      setCallStatus(data.status);
      toast.success(`Call is now ${data.status}`, {
        duration: 4000,
      });
    } catch (error) {
      console.log(error);
      toast.error("Something went during the call!");
    } finally {
      setIsMakingTestCall(false);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const heading = mode === "create" ? "Create Agent" : "Edit Agent";
  const saveLabel = mode === "create" ? "Save Agent" : "Save Changes";

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{heading}</h1>
        <Button>{saveLabel}</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column — Collapsible Sections */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* Section 1: Basic Settings */}
          <CollapsibleSection
            title="Basic Settings"
            description="Add some information about your agent to get started."
            badge={basicSettingsMissing}
            defaultOpen
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="agent-name">
                  Agent Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="agent-name"
                  placeholder="e.g. Sales Assistant"
                  value={agentName}
                  onChange={(e) => {
                    setAgentName(e.target.value);
                    setFormChanged(true);
                  }}
                />
                {fieldErrors.agentName && (
                  <p className="text-sm text-red-500">
                    {fieldErrors.agentName}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  placeholder="Describe what this agent does..."
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setFormChanged(true);
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label>
                  Call Type <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={callType}
                  disabled={dropDownLoading}
                  onValueChange={(value) => {
                    setCallType(value);
                    setFormChanged(true);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select call type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="inbound">
                      Inbound (Receive Calls)
                    </SelectItem>
                    <SelectItem value="outbound">
                      Outbound (Make Calls)
                    </SelectItem>
                  </SelectContent>
                </Select>
                {fieldErrors.callType && (
                  <p className="text-sm text-red-500">{fieldErrors.callType}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>
                  Language <span className="text-destructive">*</span>
                </Label>

                <Select
                  value={language}
                  disabled={dropDownLoading}
                  onValueChange={(value) => {
                    setLanguage(value);
                    setFormChanged(true);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    {languages?.map((lang: Langauges) => (
                      <SelectItem key={lang?.code} value={lang?.code}>
                        {lang?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.language && (
                  <p className="text-sm text-red-500">{fieldErrors.language}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>
                  Voice <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={voice}
                  disabled={dropDownLoading}
                  onValueChange={(value) => {
                    setVoice(value);
                    setFormChanged(true);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select voice" />
                  </SelectTrigger>
                  <SelectContent>
                    {voices?.map((voice: Voices) => (
                      <SelectItem key={voice?.id} value={voice?.name}>
                        {voice?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.voice && (
                  <p className="text-sm text-red-500">{fieldErrors.voice}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>
                  Prompt <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={prompt}
                  disabled={dropDownLoading}
                  onValueChange={(value) => {
                    setPrompt(value);
                    setFormChanged(true);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select prompt" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default Prompt</SelectItem>
                    {prompts?.map((prompt: Prompts) => (
                      <SelectItem key={prompt?.id} value={prompt?.id}>
                        {prompt?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.prompt && (
                  <p className="text-sm text-red-500">{fieldErrors.prompt}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>
                  Model <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={model}
                  disabled={dropDownLoading}
                  onValueChange={(value) => {
                    setModel(value);
                    setFormChanged(true);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select model" />
                  </SelectTrigger>
                  <SelectContent>
                    {models?.map((model: Models) => (
                      <SelectItem key={model?.id} value={model?.id}>
                        {model?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.model && (
                  <p className="text-sm text-red-500">{fieldErrors.model}</p>
                )}
              </div>

              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Latency ({latency[0].toFixed(1)}s)</Label>
                  <Slider
                    value={latency}
                    onValueChange={(value) => {
                      setLatency(value);
                      setFormChanged(true);
                    }}
                    min={0.3}
                    max={1}
                    step={0.1}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>0.3s</span>
                    <span>1.0s</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Speed ({speed[0]}%)</Label>
                  <Slider
                    value={speed}
                    onValueChange={(value) => {
                      setSpeed(value);
                      setFormChanged(true);
                    }}
                    min={90}
                    max={130}
                    step={1}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>90%</span>
                    <span>130%</span>
                  </div>
                </div>
              </div>
            </div>
          </CollapsibleSection>

          {/* Section 2: Call Script */}
          <CollapsibleSection
            title="Call Script"
            description="What would you like the AI agent to say during the call?"
          >
            <div className="space-y-2">
              <Textarea
                placeholder="Write your call script here..."
                value={callScript}
                onChange={(e) => {
                  setCallScript(e.target.value);
                  setFormChanged(true);
                }}
                rows={6}
                maxLength={20000}
              />
              <p className="text-xs text-muted-foreground text-right">
                {callScript.length}/20000
              </p>
            </div>
          </CollapsibleSection>

          {/* Section 4: Service/Product Description */}
          <CollapsibleSection
            title="Service/Product Description"
            description="Add a knowledge base about your service or product."
          >
            <div className="space-y-2">
              <Textarea
                placeholder="Describe your service or product..."
                value={serviceDescription}
                onChange={(e) => {
                  setServiceDescription(e.target.value);
                  setFormChanged(true);
                }}
                rows={6}
                maxLength={20000}
              />
              <p className="text-xs text-muted-foreground text-right">
                {serviceDescription.length}/20000
              </p>
            </div>
          </CollapsibleSection>

          {/* Section 5: Reference Data */}
          <CollapsibleSection
            title="Reference Data"
            description="Enhance your agent's knowledge base with uploaded files."
          >
            <div className="space-y-4">
              {/* Drop zone */}
              <div
                className={`relative rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/25"
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  multiple
                  accept={ACCEPTED_TYPES.join(",")}
                  onChange={(e) => {
                    handleFiles(e.target.files);
                    setFormChanged(true);
                  }}
                />
                <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">
                  Drag & drop files here, or{" "}
                  <button
                    type="button"
                    className="text-primary underline cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    browse
                  </button>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Accepted: .pdf, .doc, .docx, .txt, .csv, .xlsx, .xls
                </p>
              </div>

              {/* File list */}
              {uploadedFiles.length > 0 ? (
                <div className="space-y-2">
                  {uploadedFiles.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-md border px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="text-sm truncate">{f.name}</span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {formatFileSize(f.size)}
                        </span>
                      </div>

                      <div className="flex gap-2 items-center">
                        <span className="text-xs">
                          {f.status === "uploading" && (
                            <span className="text-[#eeb42c]">Uploading</span>
                          )}
                          {f.status === "success" && (
                            <span className="text-[#2c9e38]">
                              Uploaded Successfully
                            </span>
                          )}
                          {f.status === "error" && (
                            <span className="text-[#ee2c46]">Failed</span>
                          )}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          onClick={() => {
                            removeFile(i);
                            setFormChanged(true);
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
                  <FileText className="h-10 w-10 mb-2" />
                  <p className="text-sm">No Files Available</p>
                </div>
              )}
            </div>
          </CollapsibleSection>

          {/* Section 6: Tools */}
          <CollapsibleSection
            title="Tools"
            description="Tools that allow the AI agent to perform call-handling actions and manage session control."
          >
            <FieldGroup className="w-full">
              <FieldLabel htmlFor="switch-hangup">
                <Field orientation="horizontal" className="items-center">
                  <FieldContent>
                    <FieldTitle>Allow hang up</FieldTitle>
                    <FieldDescription>
                      Select if you would like to allow the agent to hang up the
                      call
                    </FieldDescription>
                  </FieldContent>
                  <Switch id="switch-hangup" />
                </Field>
              </FieldLabel>
              <FieldLabel htmlFor="switch-callback">
                <Field orientation="horizontal" className="items-center">
                  <FieldContent>
                    <FieldTitle>Allow callback</FieldTitle>
                    <FieldDescription>
                      Select if you would like to allow the agent to make
                      callbacks
                    </FieldDescription>
                  </FieldContent>
                  <Switch id="switch-callback" />
                </Field>
              </FieldLabel>
              <FieldLabel htmlFor="switch-transfer">
                <Field orientation="horizontal" className="items-center">
                  <FieldContent>
                    <FieldTitle>Live transfer</FieldTitle>
                    <FieldDescription>
                      Select if you want to transfer the call to a human agent
                    </FieldDescription>
                  </FieldContent>
                  <Switch id="switch-transfer" />
                </Field>
              </FieldLabel>
            </FieldGroup>
          </CollapsibleSection>
        </div>

        {/* Right Column — Sticky Test Call Card */}
        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="h-5 w-5" />
                  Test Call
                </CardTitle>
                <CardDescription>
                  Make a test call to preview your agent. Each test call will
                  deduct credits from your account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="test-first-name">First Name</Label>
                      <Input
                        id="test-first-name"
                        placeholder="John"
                        value={testFirstName}
                        onChange={(e) => {
                          setTestFirstName(e.target.value);
                          setFormChanged(true);
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="test-last-name">Last Name</Label>
                      <Input
                        id="test-last-name"
                        placeholder="Doe"
                        value={testLastName}
                        onChange={(e) => {
                          setTestLastName(e.target.value);
                          setFormChanged(true);
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Gender</Label>
                    <Select
                      value={testGender}
                      onValueChange={(value) => {
                        setTestGender(value);
                        setFormChanged(true);
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="test-phone">
                      Phone Number <span className="text-destructive">*</span>
                    </Label>
                    <PhoneInput
                      defaultCountry="EG"
                      value={testPhone}
                      onChange={(value) => {
                        setTestPhone(value);
                        setFormChanged(true);
                      }}
                      placeholder="Enter phone number"
                    />
                  </div>
                  {testCallFields.testPhone && (
                    <p className="text-sm text-red-500">
                      {testCallFields.testPhone}
                    </p>
                  )}

                  <Button
                    className="w-full"
                    disabled={!agentId || formChanged}
                    onClick={handleTestCall}
                  >
                    <Phone className="mr-2 h-4 w-4" />
                    {isMakingTestCall
                      ? "Making Test Call..."
                      : "Start Test Call"}
                  </Button>
                  {callStatus && (
                    <p className="text-sm text-green-600">
                      Call Status: {callStatus}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Sticky bottom save bar */}
      <div className="sticky bottom-0 -mx-6 -mb-6 border-t bg-background px-6 py-4">
        <div className="flex justify-end">
          <Button onClick={handleSaveAgent} disabled={isSavingAgent}>
            {isSavingAgent ? "Saving..." : saveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
