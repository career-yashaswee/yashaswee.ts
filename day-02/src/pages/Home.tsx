import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowClockwise,
  Circle,
  Clock,
  XCircle,
  CheckCircle,
  WarningCircle,
  Spinner,
  ArrowRight,
  Scales,
} from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { debounce } from "@/utils/debounce";
import { rateLimiter } from "@/utils/rate-limiter";

// Constants
const DEBOUNCE_TIME = 600; // milliseconds
const RATE_LIMITER_MAX_CALLS = 1; // maximum executions
const RATE_LIMITER_WINDOW_MS = 5000; // time window in milliseconds
const QUERY_RESOLUTION_TIME = 1000; // milliseconds

type Status = "idle" | "pending" | "executing" | "exceeded";

function Home() {
  const [inputValue, setInputValue] = useState("");
  const [interactions, setInteractions] = useState(0);

  // Debouncer state
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [debouncedExecutions, setDebouncedExecutions] = useState(0);
  const [debouncedStatus, setDebouncedStatus] = useState<Status>("idle");
  const [debouncedPendingTime, setDebouncedPendingTime] = useState(0);
  const [debouncedWithoutModifications, setDebouncedWithoutModifications] =
    useState(0);
  const [debounceResetKey, setDebounceResetKey] = useState(0);
  const debounceStartTimeRef = useRef<number | null>(null);

  // Rate limiter state
  const [rateLimitedQuery, setRateLimitedQuery] = useState("");
  const [rateLimitedExecutions, setRateLimitedExecutions] = useState(0);
  const [rateLimitedRejections, setRateLimitedRejections] = useState(0);
  const [rateLimitedStatus, setRateLimitedStatus] = useState<Status>("idle");
  const [rateLimitedWithoutModifications, setRateLimitedWithoutModifications] =
    useState(0);

  // Simulate API call that takes ~300ms
  const simulateApiCall = useCallback(
    async (
      query: string,
      setQuery: (q: string) => void,
      setStatus: (s: Status) => void
    ) => {
      setStatus("executing");
      await new Promise((resolve) =>
        setTimeout(resolve, QUERY_RESOLUTION_TIME)
      );
      setQuery(query);
      setStatus("idle");
    },
    []
  );

  // Debounced function
  const debouncedCallback = useCallback(
    (...args: unknown[]) => {
      const query = args[0] as string;
      setDebouncedStatus("executing");
      setDebouncedPendingTime(0);
      simulateApiCall(query, setDebouncedQuery, setDebouncedStatus).then(() => {
        setDebouncedExecutions((prev) => prev + 1);
      });
    },
    [simulateApiCall]
  );

  const debouncedApiCall = useMemo(
    () => debounce(debouncedCallback, DEBOUNCE_TIME),
    [debouncedCallback]
  );

  // Countdown timer for debouncer pending state
  useEffect(() => {
    if (debouncedStatus !== "pending") {
      debounceStartTimeRef.current = null;
      return;
    }

    // Reset start time when pending state starts or timer is reset
    debounceStartTimeRef.current = Date.now();

    const interval = setInterval(() => {
      if (debounceStartTimeRef.current !== null) {
        const elapsed = Date.now() - debounceStartTimeRef.current;
        const remaining = Math.max(0, DEBOUNCE_TIME - elapsed);
        setDebouncedPendingTime(remaining);

        if (remaining === 0) {
          clearInterval(interval);
          debounceStartTimeRef.current = null;
        }
      }
    }, 100); // Update every 10ms for smooth countdown

    return () => {
      clearInterval(interval);
    };
  }, [debouncedStatus, debounceResetKey]);

  // Rate limited function
  const rateLimitedApiCall = useRef(
    rateLimiter(
      (...args: unknown[]) => {
        const query = args[0] as string;
        setRateLimitedStatus("executing");
        simulateApiCall(query, setRateLimitedQuery, setRateLimitedStatus).then(
          () => {
            setRateLimitedExecutions((prev) => prev + 1);
          }
        );
      },
      RATE_LIMITER_MAX_CALLS,
      RATE_LIMITER_WINDOW_MS
    )
  ).current;

  const handleReset = () => {
    setInputValue("");
    setInteractions(0);
    setDebouncedQuery("");
    setDebouncedExecutions(0);
    setDebouncedStatus("idle");
    setDebouncedPendingTime(0);
    setDebouncedWithoutModifications(0);
    debounceStartTimeRef.current = null;
    setDebounceResetKey(0);
    setRateLimitedQuery("");
    setRateLimitedExecutions(0);
    setRateLimitedRejections(0);
    setRateLimitedStatus("idle");
    setRateLimitedWithoutModifications(0);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    setInteractions((prev) => prev + 1);

    // Track without modifications (every interaction would trigger)
    setDebouncedWithoutModifications((prev) => prev + 1);
    setRateLimitedWithoutModifications((prev) => prev + 1);

    // Debounced call - set pending when input changes
    if (debouncedStatus === "idle" || debouncedStatus === "executing") {
      setDebouncedStatus("pending");
      setDebouncedPendingTime(DEBOUNCE_TIME);
      // Trigger timer restart by incrementing reset key
      setDebounceResetKey((prev) => prev + 1);
    } else if (debouncedStatus === "pending") {
      // Already pending - reset the timer for the new input
      setDebouncedPendingTime(DEBOUNCE_TIME);
      setDebounceResetKey((prev) => prev + 1);
    }
    debouncedApiCall(value);

    // Rate limited call - executes immediately when allowed, no pending state
    // Always call limited() to get accurate rejection tracking
    const allowed = rateLimitedApiCall.limited(value);

    if (!allowed) {
      // Request is rejected - track rejection and set exceeded status
      setRateLimitedRejections((prev) => prev + 1);
      setRateLimitedStatus("exceeded");
    }
    // If allowed, the rateLimitedApiCall will set status to "executing" directly
  };

  // Calculate reduction percentages
  const debouncedReduction =
    debouncedWithoutModifications > 0
      ? ((debouncedWithoutModifications - debouncedExecutions) /
          debouncedWithoutModifications) *
        100
      : 0;

  const rateLimitedReduction =
    rateLimitedWithoutModifications > 0
      ? ((rateLimitedWithoutModifications - rateLimitedExecutions) /
          rateLimitedWithoutModifications) *
        100
      : 0;

  const getStatusBadgeVariant = (status: Status) => {
    switch (status) {
      case "idle":
        return "outline";
      case "pending":
        return "secondary";
      case "executing":
        return "default";
      case "exceeded":
        return "destructive";
      default:
        return "outline";
    }
  };

  const getStatusIcon = (status: Status) => {
    switch (status) {
      case "idle":
        return <Circle className="size-3" />;
      case "pending":
        return <Clock className="size-3" />;
      case "executing":
        return <Spinner className="size-3 animate-spin" />;
      case "exceeded":
        return <XCircle className="size-3" />;
      default:
        return <Circle className="size-3" />;
    }
  };

  const getSyncIcon = (isSynced: boolean) => {
    return isSynced ? (
      <CheckCircle className="size-3" />
    ) : (
      <WarningCircle className="size-3" />
    );
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <Scales className="size-6 text-primary" weight="duotone" />
            Compare
          </h1>
          <Link to="/debounce">
            <Button variant="outline" size="sm">
              <ArrowRight className="size-3" />
              Go to Debounce
            </Button>
          </Link>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="input">Input</Label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="xs"
                onClick={handleReset}
                className="h-5"
              >
                <ArrowClockwise className="size-3" />
                Reset
              </Button>
              <Badge variant="outline">Interactions: {interactions}</Badge>
            </div>
          </div>
          <Input
            id="input"
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            placeholder="Type to see debouncing and rate limiting in action..."
            className="w-full"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Debouncer Card */}
          <Card>
            <CardHeader>
              <CardTitle>Debouncer</CardTitle>
              <CardDescription>
                Delays execution until after {DEBOUNCE_TIME}ms of inactivity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">QueryString:</span>
                  <span className="font-mono text-xs">
                    {debouncedQuery || "(empty)"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Status:</span>
                  <Badge
                    variant={getStatusBadgeVariant(debouncedStatus)}
                    className="flex items-center gap-1"
                  >
                    {getStatusIcon(debouncedStatus)}
                    {debouncedStatus === "pending" && debouncedPendingTime > 0
                      ? `pending (${(debouncedPendingTime / 1000).toFixed(1)}s)`
                      : debouncedStatus}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Sync:</span>
                  <Badge
                    variant={
                      inputValue === debouncedQuery ? "default" : "secondary"
                    }
                    className="flex items-center gap-1"
                  >
                    {getSyncIcon(inputValue === debouncedQuery)}
                    {inputValue === debouncedQuery ? "Synced" : "out of Sync"}
                  </Badge>
                </div>
                <Separator />
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Executions:</span>
                    <span className="font-medium">{debouncedExecutions}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Reduction:</span>
                    <span className="font-medium">
                      {debouncedReduction.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rate Limiter Card */}
          <Card>
            <CardHeader>
              <CardTitle>Rate Limiter</CardTitle>
              <CardDescription>
                Allows max {RATE_LIMITER_MAX_CALLS} executions per{" "}
                {RATE_LIMITER_WINDOW_MS}ms window
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">QueryString:</span>
                  <span className="font-mono text-xs">
                    {rateLimitedQuery || "(empty)"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Status:</span>
                  <Badge
                    variant={getStatusBadgeVariant(rateLimitedStatus)}
                    className="flex items-center gap-1"
                  >
                    {getStatusIcon(rateLimitedStatus)}
                    {rateLimitedStatus}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Sync:</span>
                  <Badge
                    variant={
                      inputValue === rateLimitedQuery ? "default" : "secondary"
                    }
                    className="flex items-center gap-1"
                  >
                    {getSyncIcon(inputValue === rateLimitedQuery)}
                    {inputValue === rateLimitedQuery ? "Synced" : "out of Sync"}
                  </Badge>
                </div>
                <Separator />
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Executions:</span>
                    <span className="font-medium">{rateLimitedExecutions}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Rejections:</span>
                    <span className="font-medium">{rateLimitedRejections}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Reduction:</span>
                    <span className="font-medium">
                      {rateLimitedReduction.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default Home;
