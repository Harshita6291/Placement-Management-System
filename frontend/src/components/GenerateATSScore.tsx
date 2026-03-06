import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Sparkles } from "lucide-react";
import API_BASE from "@/lib/api";
import auth from "@/lib/auth";

const GenerateATSScore: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async () => {
    const stored = auth.getUser();
    const id = stored?.user?._id || stored?.user?.id;
    if (!id) {
      toast({
        title: "Not logged in",
        description: "Please log in to generate an ATS score.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/score-resume/${encodeURIComponent(id)}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || data?.detail || "Score generation failed");
      }

      toast({
        title: "ATS Score Generated",
        description: `Your resume has been analyzed successfully! Score: ${data?.result?.ats_metrics?.total_score || 'N/A'}/100`,
      });

      // Notify other components to refresh
      try {
        window.dispatchEvent(new Event("pms_resume_updated"));
      } catch (e) { }
    } catch (e: any) {
      toast({
        title: "Error",
        description: e?.message || "Failed to generate ATS score. Make sure the Python analysis service is running.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleGenerate}
      disabled={loading}
      size="sm"
      className="gap-2"
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          Analyzing...
        </>
      ) : (
        <>
          <Sparkles className="w-4 h-4" />
          Generate ATS Score
        </>
      )}
    </Button>
  );
};

export default GenerateATSScore;
