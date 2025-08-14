"use client";

import { type ReactNode, useCallback, useMemo, useState } from "react";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import { encodeFunctionData } from "viem";
import {
  Transaction,
  TransactionButton,
  TransactionToast,
  TransactionToastAction,
  TransactionToastIcon,
  TransactionToastLabel,
  TransactionError,
  TransactionResponse,
  TransactionStatusAction,
  TransactionStatusLabel,
  TransactionStatus,
} from "@coinbase/onchainkit/transaction";
import { useNotification } from "@coinbase/onchainkit/minikit";

// BasicVoting contract ABI
const VOTING_CONTRACT_ABI = [
  {
    inputs: [],
    stateMutability: "nonpayable",
    type: "constructor"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "previousOwner", type: "address" },
      { indexed: true, name: "newOwner", type: "address" }
    ],
    name: "OwnershipTransferred",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "proposalId", type: "uint256" },
      { indexed: false, name: "title", type: "string" },
      { indexed: false, name: "description", type: "string" },
      { indexed: true, name: "creator", type: "address" },
      { indexed: false, name: "startTime", type: "uint256" },
      { indexed: false, name: "endTime", type: "uint256" }
    ],
    name: "ProposalCreated",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "proposalId", type: "uint256" }
    ],
    name: "ProposalExecuted",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "proposalId", type: "uint256" },
      { indexed: true, name: "voter", type: "address" },
      { indexed: false, name: "support", type: "bool" },
      { indexed: false, name: "timestamp", type: "uint256" }
    ],
    name: "VoteCast",
    type: "event"
  },
  {
    inputs: [
      { name: "title", type: "string" },
      { name: "description", type: "string" },
      { name: "duration", type: "uint256" }
    ],
    name: "createProposal",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ name: "proposalId", type: "uint256" }],
    name: "executeProposal",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [],
    name: "getActiveProposals",
    outputs: [{ name: "", type: "uint256[]" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "getAllProposals",
    outputs: [{ name: "", type: "uint256[]" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "proposalId", type: "uint256" }],
    name: "getProposal",
    outputs: [
      { name: "id", type: "uint256" },
      { name: "title", type: "string" },
      { name: "description", type: "string" },
      { name: "creator", type: "address" },
      { name: "startTime", type: "uint256" },
      { name: "endTime", type: "uint256" },
      { name: "yesVotes", type: "uint256" },
      { name: "noVotes", type: "uint256" },
      { name: "executed", type: "bool" },
      { name: "exists", type: "bool" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "getProposalCount",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "proposalId", type: "uint256" }],
    name: "getProposalResults",
    outputs: [
      { name: "yesVotes", type: "uint256" },
      { name: "noVotes", type: "uint256" },
      { name: "totalVotes", type: "uint256" },
      { name: "passed", type: "bool" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "getStats",
    outputs: [
      { name: "totalProposals", type: "uint256" },
      { name: "activeProposals", type: "uint256" },
      { name: "executedProposals", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      { name: "proposalId", type: "uint256" },
      { name: "voter", type: "address" }
    ],
    name: "getVote",
    outputs: [
      { name: "userHasVoted", type: "bool" },
      { name: "voteSupport", type: "bool" },
      { name: "voteTimestamp", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      { name: "proposalId", type: "uint256" },
      { name: "voter", type: "address" }
    ],
    name: "hasVoted",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "proposalId", type: "uint256" }],
    name: "isProposalActive",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "owner",
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      { name: "", type: "uint256" }
    ],
    name: "proposals",
    outputs: [
      { name: "id", type: "uint256" },
      { name: "title", type: "string" },
      { name: "description", type: "string" },
      { name: "creator", type: "address" },
      { name: "startTime", type: "uint256" },
      { name: "endTime", type: "uint256" },
      { name: "yesVotes", type: "uint256" },
      { name: "noVotes", type: "uint256" },
      { name: "executed", type: "bool" },
      { name: "exists", type: "bool" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "newOwner", type: "address" }],
    name: "transferOwnership",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      { name: "proposalId", type: "uint256" },
      { name: "support", type: "bool" }
    ],
    name: "vote",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      { name: "", type: "uint256" },
      { name: "", type: "address" }
    ],
    name: "votes",
    outputs: [
      { name: "hasVoted", type: "bool" },
      { name: "support", type: "bool" },
      { name: "timestamp", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  }
] as const;

// Deployed BasicVoting contract address on Base Sepolia Testnet
const VOTING_CONTRACT_ADDRESS = "0x239634783557eE847B9fd719afc869F5c100859C" as const;

type Proposal = {
  id: number;
  title: string;
  description: string;
  creator: string;
  startTime: bigint;
  endTime: bigint;
  yesVotes: bigint;
  noVotes: bigint;
  executed: boolean;
};

type ButtonProps = {
  children: ReactNode;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  icon?: ReactNode;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  onClick,
  disabled = false,
  type = "button",
  icon,
}: ButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0052FF] disabled:opacity-50 disabled:pointer-events-none";

  const variantClasses = {
    primary:
      "bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-background)]",
    secondary:
      "bg-[var(--app-gray)] hover:bg-[var(--app-gray-dark)] text-[var(--app-foreground)]",
    outline:
      "border border-[var(--app-accent)] hover:bg-[var(--app-accent-light)] text-[var(--app-accent)]",
    ghost:
      "hover:bg-[var(--app-accent-light)] text-[var(--app-foreground-muted)]",
  };

  const sizeClasses = {
    sm: "text-xs px-2.5 py-1.5 rounded-md",
    md: "text-sm px-4 py-2 rounded-lg",
    lg: "text-base px-6 py-3 rounded-lg",
  };

  return (
    <button
      type={type}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <span className="flex items-center mr-2">{icon}</span>}
      {children}
    </button>
  );
}

type CardProps = {
  title?: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

function Card({
  title,
  children,
  className = "",
  onClick,
}: CardProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (onClick && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      className={`bg-[var(--app-card-bg)] backdrop-blur-md rounded-xl shadow-lg border border-[var(--app-card-border)] overflow-hidden transition-all hover:shadow-xl ${className} ${onClick ? "cursor-pointer" : ""}`}
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      tabIndex={onClick ? 0 : undefined}
      role={onClick ? "button" : undefined}
    >
      {title && (
        <div className="px-5 py-3 border-b border-[var(--app-card-border)]">
          <h3 className="text-lg font-medium text-[var(--app-foreground)]">
            {title}
          </h3>
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

type FeaturesProps = {
  setActiveTab: (tab: string) => void;
  onProposalCreated?: () => void;
};

export function Features({ setActiveTab, onProposalCreated }: FeaturesProps) {
  const { address } = useAccount();
  const [proposalTitle, setProposalTitle] = useState("");
  const [proposalDescription, setProposalDescription] = useState("");
  const [proposalDuration, setProposalDuration] = useState("24");
  const sendNotification = useNotification();
  const queryClient = useQueryClient();

  const createProposalCalls = useMemo(() => {
    if (!proposalTitle.trim() || !proposalDescription.trim() || !proposalDuration) return [];
    
    const durationInSeconds = BigInt(parseInt(proposalDuration) * 3600); // Convert hours to seconds
    
    try {
      const data = encodeFunctionData({
        abi: VOTING_CONTRACT_ABI,
        functionName: "createProposal",
        args: [proposalTitle, proposalDescription, durationInSeconds],
      });
      
      return [
        {
          to: VOTING_CONTRACT_ADDRESS,
          data,
          value: BigInt(0),
        },
      ];
    } catch (error) {
      console.error("Error encoding transaction:", error);
      return [];
    }
  }, [proposalTitle, proposalDescription, proposalDuration]);

  const handleCreateSuccess = useCallback(async () => {
    setProposalTitle("");
    setProposalDescription("");
    setProposalDuration("24");
    
    // Invalidate and refetch contract data immediately
    await queryClient.invalidateQueries({ queryKey: ['readContract'] });
    
    // Trigger proposal refresh
    if (onProposalCreated) {
      onProposalCreated();
    }
    
    await sendNotification({
      title: "Proposal Created!",
      body: `Your proposal has been created successfully!`,
    });
    
    // Go back to home to see the new proposal
    setTimeout(() => setActiveTab("home"), 500);
  }, [sendNotification, onProposalCreated, setActiveTab, queryClient]);

  return (
    <div className="space-y-6 animate-fade-in">
      <Card title="Create New Proposal">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--app-foreground)] mb-2">
              Proposal Title
            </label>
            <input
              type="text"
              value={proposalTitle}
              onChange={(e) => setProposalTitle(e.target.value)}
              placeholder="Enter proposal title..."
              className="w-full px-3 py-2 bg-[var(--app-card-bg)] border border-[var(--app-card-border)] rounded-lg text-[var(--app-foreground)] placeholder-[var(--app-foreground-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--app-accent)]"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-[var(--app-foreground)] mb-2">
              Description
            </label>
            <textarea
              value={proposalDescription}
              onChange={(e) => setProposalDescription(e.target.value)}
              placeholder="Enter proposal description..."
              rows={3}
              className="w-full px-3 py-2 bg-[var(--app-card-bg)] border border-[var(--app-card-border)] rounded-lg text-[var(--app-foreground)] placeholder-[var(--app-foreground-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--app-accent)] resize-none"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-[var(--app-foreground)] mb-2">
              Duration (hours)
            </label>
            <input
              type="number"
              value={proposalDuration}
              onChange={(e) => setProposalDuration(e.target.value)}
              placeholder="24"
              min="1"
              max="168"
              className="w-full px-3 py-2 bg-[var(--app-card-bg)] border border-[var(--app-card-border)] rounded-lg text-[var(--app-foreground)] placeholder-[var(--app-foreground-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--app-accent)]"
            />
          </div>

          {address ? (
            <Transaction
              calls={createProposalCalls}
              onSuccess={handleCreateSuccess}
              onError={(error: TransactionError) => {
                console.error("Create proposal failed:", error);
              }}
            >
              <TransactionButton 
                className="w-full text-white text-md"
                disabled={!proposalTitle.trim() || !proposalDescription.trim() || !proposalDuration}
                text="Create Proposal"
              />
              <TransactionStatus>
                <TransactionStatusAction />
                <TransactionStatusLabel />
              </TransactionStatus>
              <TransactionToast className="mb-4">
                <TransactionToastIcon />
                <TransactionToastLabel />
                <TransactionToastAction />
              </TransactionToast>
            </Transaction>
          ) : (
            <p className="text-yellow-400 text-sm text-center">
              Connect your wallet to create proposals - anyone can participate!
            </p>
          )}

          <Button variant="outline" onClick={() => setActiveTab("home")}>
            Back to Proposals
          </Button>
        </div>
      </Card>
    </div>
  );
}

type HomeProps = {
  setActiveTab: (tab: string) => void;
  refreshTrigger?: number;
};

export function Home({ setActiveTab }: HomeProps) {
  
  // Read proposals from the contract
  const { data: proposalCount } = useReadContract({
    address: VOTING_CONTRACT_ADDRESS,
    abi: VOTING_CONTRACT_ABI,
    functionName: "getProposalCount",
    query: {
      refetchInterval: 3000, // Refresh every 3 seconds
    },
  });

  // Create contract calls for all proposals
  const proposalContracts = useMemo(() => {
    if (!proposalCount || Number(proposalCount) === 0) return [];
    
    const contracts = [];
    for (let i = 1; i <= Number(proposalCount); i++) {
      contracts.push({
        address: VOTING_CONTRACT_ADDRESS,
        abi: VOTING_CONTRACT_ABI,
        functionName: "getProposal",
        args: [BigInt(i)],
      } as const);
    }
    return contracts;
  }, [proposalCount]);

  // Fetch all proposals at once
  const { data: proposalData, isLoading: isLoadingProposals } = useReadContracts({
    contracts: proposalContracts,
    query: {
      refetchInterval: 3000, // Refresh every 3 seconds
    },
  });

  // Transform contract data to Proposal objects
  const allProposals = useMemo(() => {
    if (!proposalData) return [];
    
    return proposalData
      .map((result) => {
        if (result.status !== 'success' || !result.result) return null;
        
        const [id, title, description, creator, startTime, endTime, yesVotes, noVotes, executed, exists] = result.result;
        
        // Only include proposals that exist
        if (!exists) return null;
        
        return {
          id: Number(id),
          title,
          description,
          creator,
          startTime: startTime,
          endTime: endTime,
          yesVotes: yesVotes,
          noVotes: noVotes,
          executed,
        } as Proposal;
      })
      .filter((proposal): proposal is Proposal => proposal !== null);
  }, [proposalData]);


  return (
    <div className="space-y-6 animate-fade-in">
      <Card title="Farcaster Voting Dapp">
        <p className="text-[var(--app-foreground-muted)] mb-4">
          Create and vote on community proposals on Base Sepolia Testnet. Anyone can participate - no verification required!
        </p>
        
        <Button
          onClick={() => setActiveTab("features")}
          icon={<Icon name="plus" size="sm" />}
        >
          Create Proposal
        </Button>
      </Card>

      <div className="space-y-4">
        <h3 className="text-lg font-medium text-[var(--app-foreground)]">
          {isLoadingProposals ? "Loading Proposals..." : `All Proposals (${allProposals.length})`}
        </h3>
        
        {isLoadingProposals ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--app-accent)] mx-auto"></div>
            <p className="mt-4 text-[var(--app-foreground-muted)]">Loading proposals from contract...</p>
          </div>
        ) : allProposals.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-[var(--app-foreground-muted)]">No proposals found. Create the first one!</p>
          </div>
        ) : (
          allProposals.map((proposal) => (
            <ProposalCard key={proposal.id} proposal={proposal} />
          ))
        )}
      </div>
    </div>
  );
}

type IconProps = {
  name: "heart" | "star" | "check" | "plus" | "arrow-right" | "vote" | "clock" | "users";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Icon({ name, size = "md", className = "" }: IconProps) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  };

  const icons = {
    heart: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <title>Heart</title>
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
    star: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <title>Star</title>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
    check: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <title>Check</title>
        <polyline points="20 6 9 17 4 12" />
      </svg>
    ),
    plus: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <title>Plus</title>
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    ),
    "arrow-right": (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <title>Arrow Right</title>
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
      </svg>
    ),
    vote: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <title>Vote</title>
        <path d="M9 11H5a2 2 0 0 0-2 2v3c0 1.1.9 2 2 2h4m-4-4l4-4 4 4m-4-4v12" />
      </svg>
    ),
    clock: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <title>Clock</title>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
    users: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <title>Users</title>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  };

  return (
    <span className={`inline-block ${sizeClasses[size]} ${className}`}>
      {icons[name]}
    </span>
  );
}

type ProposalCardProps = {
  proposal: Proposal;
};

function ProposalCard({ proposal }: ProposalCardProps) {
  const { address } = useAccount();
  const sendNotification = useNotification();
  const queryClient = useQueryClient();
  
  // Check if user has voted from contract
  const { data: hasVotedData } = useReadContract({
    address: VOTING_CONTRACT_ADDRESS,
    abi: VOTING_CONTRACT_ABI,
    functionName: "hasVoted",
    args: [BigInt(proposal.id), address || "0x0"],
    query: {
      refetchInterval: 2000, // Refresh every 2 seconds
    },
  });
  
  const hasVoted = hasVotedData || false;
  
  const isActive = proposal.endTime > BigInt(Math.floor(Date.now() / 1000));
  const timeRemaining = isActive 
    ? Number(proposal.endTime - BigInt(Math.floor(Date.now() / 1000)))
    : 0;
  
  const totalVotes = proposal.yesVotes + proposal.noVotes;
  const yesPercentage = totalVotes > BigInt(0) ? Number((proposal.yesVotes * BigInt(100)) / totalVotes) : 0;
  const noPercentage = totalVotes > BigInt(0) ? Number((proposal.noVotes * BigInt(100)) / totalVotes) : 0;

  const formatTimeRemaining = (seconds: number) => {
    if (seconds <= 0) return "Ended";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const createVoteCalls = useCallback((support: boolean) => {
    const data = encodeFunctionData({
      abi: VOTING_CONTRACT_ABI,
      functionName: "vote",
      args: [BigInt(proposal.id), support],
    });
    
    return [
      {
        to: VOTING_CONTRACT_ADDRESS,
        data,
        value: BigInt(0),
      },
    ];
  }, [proposal.id]);

  const handleVoteSuccess = useCallback(async (response: TransactionResponse, support: boolean) => {
    // Invalidate and refetch contract data immediately
    await queryClient.invalidateQueries({ queryKey: ['readContract'] });
    
    await sendNotification({
      title: "Vote Cast!",
      body: `You voted ${support ? "YES" : "NO"} on "${proposal.title}"`,
    });
  }, [sendNotification, proposal.title, queryClient]);

  return (
    <Card className="relative">
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="text-lg font-medium text-[var(--app-foreground)] mb-2">
              {proposal.title}
            </h4>
            <p className="text-sm text-[var(--app-foreground-muted)] mb-3">
              {proposal.description}
            </p>
            <div className="flex items-center space-x-4 text-sm text-[var(--app-foreground-muted)]">
              <div className="flex items-center space-x-1">
                <Icon name="users" size="sm" />
                <span>By {proposal.creator}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Icon name="clock" size="sm" />
                <span>{formatTimeRemaining(timeRemaining)}</span>
              </div>
            </div>
          </div>
          {proposal.executed && (
            <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
              Executed
            </span>
          )}
          {!isActive && !proposal.executed && (
            <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded-full">
              Ended
            </span>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-green-600">Yes: {proposal.yesVotes.toString()} ({yesPercentage}%)</span>
            <span className="text-red-600">No: {proposal.noVotes.toString()} ({noPercentage}%)</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-500 h-2 rounded-l-full" 
              style={{ width: `${yesPercentage}%` }}
            />
            <div 
              className="bg-red-500 h-2 rounded-r-full" 
              style={{ width: `${noPercentage}%`, marginTop: '-8px', marginLeft: `${yesPercentage}%` }}
            />
          </div>
        </div>

        {isActive && address && !hasVoted && (
          <div className="flex space-x-2">
            <Transaction
              calls={createVoteCalls(true)}
              onSuccess={(response) => handleVoteSuccess(response, true)}
              onError={(error: TransactionError) =>
                console.error("Vote failed:", error)
              }
            >
              <TransactionButton 
                className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm"
                text="✓ Vote Yes"
              />
            </Transaction>

            <Transaction
              calls={createVoteCalls(false)}
              onSuccess={(response) => handleVoteSuccess(response, false)}
              onError={(error: TransactionError) =>
                console.error("Vote failed:", error)
              }
            >
              <TransactionButton 
                className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm"
                text="× Vote No"
              />
            </Transaction>
          </div>
        )}

        {isActive && !address && (
          <p className="text-yellow-400 text-sm text-center">
            Connect your wallet to vote - anyone can participate!
          </p>
        )}

        {hasVoted && (
          <p className="text-green-400 text-sm text-center">
            ✓ You have already voted on this proposal
          </p>
        )}
      </div>
    </Card>
  );
}
