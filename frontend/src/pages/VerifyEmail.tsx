import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import API_BASE from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft } from 'lucide-react';

const VerifyEmail = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { toast } = useToast();
    const [otp, setOtp] = useState('');
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [role, setRole] = useState('student');

    useEffect(() => {
        if (location.state?.email) {
            setEmail(location.state.email);
            if (location.state.role) setRole(location.state.role);
        } else {
            // If no email in state, redirect to login
            toast({
                title: 'Error',
                description: 'No email found for verification. Please login again.',
                variant: 'destructive',
            });
            navigate('/login/student');
        }
    }, [location, navigate, toast]);

    const handleVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        const roleToPath = (r: string) => {
            switch (r) {
                case 'student': return 'students';
                case 'faculty': return 'faculty';
                case 'tpo': return 'tpo';
                case 'admin': return 'admin';
                default: return 'students';
            }
        };

        try {
            const res = await fetch(`${API_BASE}/api/${roleToPath(role)}/verify-email`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, otp }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Verification failed');

            toast({
                title: 'Success',
                description: 'Email verified! You can now login.',
            });
            navigate(`/login/${role}`);
        } catch (err: any) {
            toast({
                title: 'Verification Failed',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        setIsLoading(true);
        const roleToPath = (r: string) => {
            switch (r) {
                case 'student': return 'students';
                case 'faculty': return 'faculty';
                case 'tpo': return 'tpo';
                case 'admin': return 'admin';
                default: return 'students';
            }
        };

        try {
            const res = await fetch(`${API_BASE}/api/${roleToPath(role)}/resend-verification`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Resend failed');

            toast({
                title: 'OTP Resent',
                description: 'Check your email for a new code.',
            });
        } catch (err: any) {
            toast({
                title: 'Error',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen gradient-login flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-card rounded-2xl shadow-2xl p-8 animate-scale-in">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-bold">Verify Email</h1>
                    <p className="text-muted-foreground">
                        Enter the verification code sent to <strong>{email}</strong>
                    </p>
                </div>

                <form onSubmit={handleVerify} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="otp">Verification Code</Label>
                        <Input
                            id="otp"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            placeholder="Enter 6-digit OTP"
                            className="text-center text-lg tracking-widest"
                            maxLength={6}
                            required
                        />
                    </div>

                    <Button type="submit" className="w-full" disabled={isLoading}>
                        {isLoading ? 'Verifying...' : 'Verify Account'}
                    </Button>
                </form>

                <div className="mt-4 text-center space-y-2">
                    <Button variant="link" onClick={handleResend} disabled={isLoading}>
                        Resend Code
                    </Button>
                    <div>
                        <Button variant="ghost" size="sm" onClick={() => navigate(`/login/${role}`)}>
                            <ArrowLeft size={16} className="mr-2" /> Back to Login
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VerifyEmail;
