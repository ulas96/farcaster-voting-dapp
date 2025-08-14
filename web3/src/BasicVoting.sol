// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title BasicVoting
 * @dev A simple decentralized voting contract where anyone can create proposals and vote
 * No external dependencies - fully self-contained
 */
contract BasicVoting {
    struct Proposal {
        uint256 id;
        string title;
        string description;
        address creator;
        uint256 startTime;
        uint256 endTime;
        uint256 yesVotes;
        uint256 noVotes;
        bool executed;
        bool exists;
    }

    struct Vote {
        bool hasVoted;
        bool support; // true for yes, false for no
        uint256 timestamp;
    }

    // State variables
    address public owner;
    uint256 private _proposalCounter;
    
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => Vote)) public votes; // proposalId => voter => Vote
    
    // Events
    event ProposalCreated(
        uint256 indexed proposalId,
        string title,
        string description,
        address indexed creator,
        uint256 startTime,
        uint256 endTime
    );
    
    event VoteCast(
        uint256 indexed proposalId,
        address indexed voter,
        bool support,
        uint256 timestamp
    );
    
    event ProposalExecuted(uint256 indexed proposalId);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier proposalExists(uint256 proposalId) {
        require(proposals[proposalId].exists, "Proposal does not exist");
        _;
    }
    
    modifier onlyDuringVotingPeriod(uint256 proposalId) {
        require(block.timestamp >= proposals[proposalId].startTime, "Voting has not started yet");
        require(block.timestamp <= proposals[proposalId].endTime, "Voting period has ended");
        _;
    }
    
    modifier hasNotVoted(uint256 proposalId) {
        require(!votes[proposalId][msg.sender].hasVoted, "You have already voted on this proposal");
        _;
    }

    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    /**
     * @dev Transfer ownership to a new owner
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "New owner cannot be zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /**
     * @dev Create a new proposal - anyone can create
     * @param title The title of the proposal
     * @param description The description of the proposal
     * @param duration Duration of voting period in seconds
     */
    function createProposal(
        string calldata title,
        string calldata description,
        uint256 duration
    ) external returns (uint256) {
        require(bytes(title).length > 0, "Title cannot be empty");
        require(bytes(description).length > 0, "Description cannot be empty");
        require(duration > 0, "Duration must be greater than 0");
        require(duration <= 30 days, "Duration cannot exceed 30 days");

        _proposalCounter++;
        uint256 proposalId = _proposalCounter;
        
        uint256 startTime = block.timestamp;
        uint256 endTime = startTime + duration;
        
        proposals[proposalId] = Proposal({
            id: proposalId,
            title: title,
            description: description,
            creator: msg.sender,
            startTime: startTime,
            endTime: endTime,
            yesVotes: 0,
            noVotes: 0,
            executed: false,
            exists: true
        });
        
        emit ProposalCreated(proposalId, title, description, msg.sender, startTime, endTime);
        
        return proposalId;
    }

    /**
     * @dev Cast a vote on a proposal - anyone can vote
     * @param proposalId The ID of the proposal
     * @param support True for yes, false for no
     */
    function vote(uint256 proposalId, bool support) 
        external 
        proposalExists(proposalId)
        onlyDuringVotingPeriod(proposalId)
        hasNotVoted(proposalId)
    {
        votes[proposalId][msg.sender] = Vote({
            hasVoted: true,
            support: support,
            timestamp: block.timestamp
        });
        
        if (support) {
            proposals[proposalId].yesVotes++;
        } else {
            proposals[proposalId].noVotes++;
        }
        
        emit VoteCast(proposalId, msg.sender, support, block.timestamp);
    }

    /**
     * @dev Execute a proposal (for future functionality like governance actions)
     * @param proposalId The ID of the proposal to execute
     */
    function executeProposal(uint256 proposalId) 
        external 
        onlyOwner 
        proposalExists(proposalId) 
    {
        require(block.timestamp > proposals[proposalId].endTime, "Voting period is still active");
        require(!proposals[proposalId].executed, "Proposal already executed");
        require(proposals[proposalId].yesVotes > proposals[proposalId].noVotes, "Proposal did not pass");
        
        proposals[proposalId].executed = true;
        
        emit ProposalExecuted(proposalId);
        
        // Add execution logic here (e.g., treasury operations, parameter changes, etc.)
    }

    /**
     * @dev Get proposal details
     * @param proposalId The ID of the proposal
     */
    function getProposal(uint256 proposalId) 
        external 
        view 
        proposalExists(proposalId) 
        returns (
            uint256 id,
            string memory title,
            string memory description,
            address creator,
            uint256 startTime,
            uint256 endTime,
            uint256 yesVotes,
            uint256 noVotes,
            bool executed,
            bool exists
        ) 
    {
        Proposal memory proposal = proposals[proposalId];
        return (
            proposal.id,
            proposal.title,
            proposal.description,
            proposal.creator,
            proposal.startTime,
            proposal.endTime,
            proposal.yesVotes,
            proposal.noVotes,
            proposal.executed,
            proposal.exists
        );
    }

    /**
     * @dev Get vote information for a user on a specific proposal
     * @param proposalId The ID of the proposal
     * @param voter The address of the voter
     */
    function getVote(uint256 proposalId, address voter) 
        external 
        view 
        proposalExists(proposalId) 
        returns (bool userHasVoted, bool voteSupport, uint256 voteTimestamp) 
    {
        Vote memory userVote = votes[proposalId][voter];
        return (userVote.hasVoted, userVote.support, userVote.timestamp);
    }

    /**
     * @dev Check if a user has voted on a proposal
     * @param proposalId The ID of the proposal
     * @param voter The address of the voter
     */
    function hasVoted(uint256 proposalId, address voter) 
        external 
        view 
        proposalExists(proposalId) 
        returns (bool) 
    {
        return votes[proposalId][voter].hasVoted;
    }

    /**
     * @dev Get the current proposal count
     */
    function getProposalCount() external view returns (uint256) {
        return _proposalCounter;
    }

    /**
     * @dev Check if a proposal is active (voting period)
     * @param proposalId The ID of the proposal
     */
    function isProposalActive(uint256 proposalId) 
        external 
        view 
        proposalExists(proposalId) 
        returns (bool) 
    {
        return block.timestamp >= proposals[proposalId].startTime && 
               block.timestamp <= proposals[proposalId].endTime;
    }

    /**
     * @dev Get proposal results
     * @param proposalId The ID of the proposal
     */
    function getProposalResults(uint256 proposalId) 
        external 
        view 
        proposalExists(proposalId) 
        returns (uint256 yesVotes, uint256 noVotes, uint256 totalVotes, bool passed) 
    {
        Proposal memory proposal = proposals[proposalId];
        yesVotes = proposal.yesVotes;
        noVotes = proposal.noVotes;
        totalVotes = yesVotes + noVotes;
        passed = yesVotes > noVotes;
    }

    /**
     * @dev Get all active proposals (for frontend display)
     * @dev Note: This is a simple implementation. For production, consider pagination
     */
    function getActiveProposals() external view returns (uint256[] memory) {
        uint256 totalProposals = _proposalCounter;
        uint256[] memory activeProposals = new uint256[](totalProposals);
        uint256 activeCount = 0;
        
        for (uint256 i = 1; i <= totalProposals; i++) {
            if (proposals[i].exists && 
                block.timestamp >= proposals[i].startTime && 
                block.timestamp <= proposals[i].endTime) {
                activeProposals[activeCount] = i;
                activeCount++;
            }
        }
        
        // Resize array to actual active count
        uint256[] memory result = new uint256[](activeCount);
        for (uint256 i = 0; i < activeCount; i++) {
            result[i] = activeProposals[i];
        }
        
        return result;
    }

    /**
     * @dev Get all proposals (active and ended) for display
     * @dev Note: For production, consider pagination for large datasets
     */
    function getAllProposals() external view returns (uint256[] memory) {
        uint256 totalProposals = _proposalCounter;
        uint256[] memory allProposals = new uint256[](totalProposals);
        
        for (uint256 i = 1; i <= totalProposals; i++) {
            if (proposals[i].exists) {
                allProposals[i-1] = i;
            }
        }
        
        return allProposals;
    }

    /**
     * @dev Get proposal statistics
     */
    function getStats() external view returns (uint256 totalProposals, uint256 activeProposals, uint256 executedProposals) {
        totalProposals = _proposalCounter;
        activeProposals = 0;
        executedProposals = 0;
        
        for (uint256 i = 1; i <= totalProposals; i++) {
            if (proposals[i].exists) {
                if (block.timestamp >= proposals[i].startTime && block.timestamp <= proposals[i].endTime) {
                    activeProposals++;
                }
                if (proposals[i].executed) {
                    executedProposals++;
                }
            }
        }
    }
}