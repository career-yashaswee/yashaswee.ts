import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { CircularProgress } from "@/components/ui/circular-progress";
import { ArrowLeft, Hourglass, ArrowClockwise } from "@phosphor-icons/react";
import { debounce } from "@/utils/implement-debounce";

interface ApiCallLog {
  id: number;
  value: string;
  timestamp: number;
}

const DEBOUNCE_TIME = 600; // milliseconds

function Debounce() {
  const [inputValue, setInputValue] = useState("");
  const [isDebounced, setIsDebounced] = useState(false);
  const [logs, setLogs] = useState<ApiCallLog[]>([]);
  const [nextLogId, setNextLogId] = useState(1);
  const [debouncePendingTime, setDebouncePendingTime] = useState(0);
  const [debounceResetKey, setDebounceResetKey] = useState(0);
  const debounceStartTimeRef = useRef<number | null>(null);

  // Simulate API call
  const makeApiCall = useCallback(
    (value: string) => {
      const newLog: ApiCallLog = {
        id: nextLogId,
        value,
        timestamp: Date.now(),
      };
      setLogs((prev) => [newLog, ...prev]);
      setNextLogId((prev) => prev + 1);
    },
    [nextLogId]
  );

  // Direct API call (no debounce)
  const directApiCall = useCallback(
    (value: string) => {
      makeApiCall(value);
    },
    [makeApiCall]
  );

  // Debounced callback - ref access happens only when callback executes, not during render
  const debouncedCallback = useCallback(
    (...args: unknown[]) => {
      const value = args[0] as string;
      setDebouncePendingTime(0);
      // Access ref only when callback executes, not during render
      if (debounceStartTimeRef.current !== null) {
        debounceStartTimeRef.current = null;
      }
      makeApiCall(value);
    },
    [makeApiCall]
  );

  // Debounced API call
  const debouncedApiCall = useMemo(
    () => debounce(debouncedCallback, DEBOUNCE_TIME),
    [debouncedCallback]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);

    if (isDebounced) {
      // Reset debounce timer when typing - increment reset key to trigger effect restart
      setDebounceResetKey((prev) => prev + 1);
      debouncedApiCall(value);
    } else {
      directApiCall(value);
    }
  };

  const handleReset = () => {
    setInputValue("");
    setLogs([]);
    setNextLogId(0);
    setDebouncePendingTime(0);
    debounceStartTimeRef.current = null;
    setDebounceResetKey(0);
  };

  // Countdown timer for debounce pending state
  useEffect(() => {
    if (!isDebounced) {
      debounceStartTimeRef.current = null;
      // Use setTimeout to avoid synchronous setState in effect
      const timeoutId = setTimeout(() => {
        setDebouncePendingTime(0);
      }, 0);
      return () => {
        clearTimeout(timeoutId);
      };
    }

    // Reset start time when pending state starts or timer is reset
    debounceStartTimeRef.current = Date.now();
    // Use setTimeout to avoid synchronous setState in effect
    const initTimeoutId = setTimeout(() => {
      setDebouncePendingTime(DEBOUNCE_TIME);
    }, 0);

    const interval = setInterval(() => {
      if (debounceStartTimeRef.current !== null) {
        const elapsed = Date.now() - debounceStartTimeRef.current;
        const remaining = Math.max(0, DEBOUNCE_TIME - elapsed);
        setDebouncePendingTime(remaining);

        if (remaining === 0) {
          clearInterval(interval);
          debounceStartTimeRef.current = null;
        }
      }
    }, 100); // Update every 100ms for smooth countdown

    return () => {
      clearTimeout(initTimeoutId);
      clearInterval(interval);
    };
  }, [isDebounced, debounceResetKey]);

  // Update relative times periodically
  const [, setUpdateTrigger] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setUpdateTrigger((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Calculate progress percentage
  const debounceProgress =
    debouncePendingTime > 0 ? (debouncePendingTime / DEBOUNCE_TIME) * 100 : 0;

  // Get color based on remaining time percentage
  const getProgressColor = (percentage: number): string => {
    if (percentage >= 81) {
      return "text-green-600"; // Dark green: 81-100%
    } else if (percentage >= 61) {
      return "text-green-400"; // Light green: 61-80%
    } else if (percentage >= 26) {
      return "text-yellow-500"; // Yellow: 26-60%
    } else {
      return "text-red-500"; // Red: 0-25%
    }
  };

  const progressColor =
    debouncePendingTime > 0
      ? getProgressColor(debounceProgress)
      : "text-muted-foreground";

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <Hourglass className="size-6 text-primary" weight="duotone" />
            Debounce
          </h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleReset}>
              <ArrowClockwise className="size-3" />
              Reset
            </Button>
            <Link to="/compare">
              <Button variant="outline" size="sm">
                <ArrowLeft className="size-3" />
                Go to Compare
              </Button>
            </Link>
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="debounce-input">Input</Label>
              <Input
                id="debounce-input"
                type="text"
                value={inputValue}
                onChange={handleInputChange}
                placeholder="Type to see API calls..."
                className="w-full"
              />
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Checkbox
                id="debounce-checkbox"
                checked={isDebounced}
                onCheckedChange={(checked) => setIsDebounced(checked === true)}
              />
              <Label htmlFor="debounce-checkbox" className="cursor-pointer">
                Debounce
              </Label>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>API Call History</CardTitle>
                <CardDescription>
                  {isDebounced
                    ? `Calls are debounced with ${DEBOUNCE_TIME}ms delay`
                    : "Calls are made immediately on each input"}
                </CardDescription>
              </div>
              {isDebounced && (
                <CircularProgress
                  value={debounceProgress}
                  size={32}
                  strokeWidth={3}
                  color={progressColor}
                >
                  <span className="text-[0.625rem] font-medium">
                    {debouncePendingTime > 0
                      ? `${(debouncePendingTime / 1000).toFixed(1)}s`
                      : "-"}
                  </span>
                </CircularProgress>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-center text-muted-foreground py-8 text-sm">
                  No API calls yet. Start typing to see calls.
                </div>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 rounded-md border border-border bg-card text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-muted-foreground">
                        #{log.id}
                      </span>
                      <span className="font-medium">
                        {log.value || "(empty)"}
                      </span>
                    </div>
                    <span className="text-muted-foreground text-xs">
                      {(() => {
                        const diff = Date.now() - log.timestamp;
                        if (diff < 60000) {
                          // Less than a minute - show seconds
                          const seconds = Math.floor(diff / 1000);
                          return `${seconds}s ago`;
                        }
                        return formatDistanceToNow(new Date(log.timestamp), {
                          addSuffix: true,
                        });
                      })()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default Debounce;
