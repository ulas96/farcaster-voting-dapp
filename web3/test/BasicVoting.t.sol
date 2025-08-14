// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/BasicVoting.sol";

contract BasicVotingTest is Test {
    BasicVoting public voting;
    address public owner;
    address public user1;
    address public user2;
    address public user3;
    address public user4;
    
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
    
    function setUp() public {
        owner = address(this);
        user1 = makeAddr("user1");
        user2 = makeAddr("user2");
        user3 = makeAddr("user3");
        user4 = makeAddr("user4");
        
        voting = new BasicVoting();
    }
    
    function testDeployment() public {
        assertEq(voting.owner(), owner);
        assertEq(voting.getProposalCount(), 0);
    }
    
    function testOwnership() public {
        assertEq(voting.owner(), owner);
        
        // Transfer ownership
        voting.transferOwnership(user1);
        assertEq(voting.owner(), user1);
        
        // Can't transfer to zero address
        vm.expectRevert("New owner cannot be zero address");
        vm.prank(user1);
        voting.transferOwnership(address(0));
    }
    
    function testCreateProposalByAnyUser() public {
        // Any user can create a proposal
        vm.startPrank(user1);
        
        string memory title = "Test Proposal by User1";
        string memory description = "This is a test proposal created by user1";
        uint256 duration = 1 days;
        
        vm.expectEmit(true, true, false, true);
        emit ProposalCreated(1, title, description, user1, block.timestamp, block.timestamp + duration);
        
        uint256 proposalId = voting.createProposal(title, description, duration);
        
        assertEq(proposalId, 1);
        assertEq(voting.getProposalCount(), 1);
        
        (uint256 id, string memory returnedTitle, string memory returnedDescription, 
         address creator, uint256 startTime, uint256 endTime, 
         uint256 yesVotes, uint256 noVotes, bool executed, bool exists) = voting.getProposal(proposalId);
         
        assertEq(id, 1);
        assertEq(returnedTitle, title);
        assertEq(returnedDescription, description);
        assertEq(creator, user1);
        assertEq(yesVotes, 0);
        assertEq(noVotes, 0);
        assertEq(executed, false);
        assertEq(exists, true);
        
        vm.stopPrank();
    }
    
    function testCreateProposalValidation() public {
        vm.startPrank(user1);
        
        // Empty title
        vm.expectRevert("Title cannot be empty");
        voting.createProposal("", "Description", 1 days);
        
        // Empty description
        vm.expectRevert("Description cannot be empty");
        voting.createProposal("Title", "", 1 days);
        
        // Zero duration
        vm.expectRevert("Duration must be greater than 0");
        voting.createProposal("Title", "Description", 0);
        
        // Duration too long
        vm.expectRevert("Duration cannot exceed 30 days");
        voting.createProposal("Title", "Description", 31 days);
        
        vm.stopPrank();
    }
    
    function testVotingByAnyUser() public {
        // Create a proposal
        vm.prank(user1);
        uint256 proposalId = voting.createProposal("Test Proposal", "Description", 1 days);
        
        // Any user can vote - Vote yes
        vm.startPrank(user2);
        vm.expectEmit(true, true, false, true);
        emit VoteCast(proposalId, user2, true, block.timestamp);
        voting.vote(proposalId, true);
        vm.stopPrank();
        
        // Another user votes no
        vm.startPrank(user3);
        voting.vote(proposalId, false);
        vm.stopPrank();
        
        // Even another user votes yes
        vm.startPrank(user4);
        voting.vote(proposalId, true);
        vm.stopPrank();
        
        // Check proposal state
        (,,,,,, uint256 yesVotes, uint256 noVotes,,) = voting.getProposal(proposalId);
        assertEq(yesVotes, 2);
        assertEq(noVotes, 1);
        
        // Check vote records
        (bool userHasVoted2, bool voteSupport2,) = voting.getVote(proposalId, user2);
        assertEq(userHasVoted2, true);
        assertEq(voteSupport2, true);
        
        (bool userHasVoted3, bool voteSupport3,) = voting.getVote(proposalId, user3);
        assertEq(userHasVoted3, true);
        assertEq(voteSupport3, false);
        
        (bool userHasVoted4, bool voteSupport4,) = voting.getVote(proposalId, user4);
        assertEq(userHasVoted4, true);
        assertEq(voteSupport4, true);
    }
    
    function testVoteFailsForNonexistentProposal() public {
        vm.startPrank(user1);
        vm.expectRevert("Proposal does not exist");
        voting.vote(999, true);
        vm.stopPrank();
    }
    
    function testVoteFailsAfterVotingPeriod() public {
        vm.prank(user1);
        uint256 proposalId = voting.createProposal("Test Proposal", "Description", 1 days);
        
        // Fast forward beyond voting period
        vm.warp(block.timestamp + 1 days + 1);
        
        vm.startPrank(user2);
        vm.expectRevert("Voting period has ended");
        voting.vote(proposalId, true);
        vm.stopPrank();
    }
    
    function testVoteFailsForDoubleVoting() public {
        vm.prank(user1);
        uint256 proposalId = voting.createProposal("Test Proposal", "Description", 1 days);
        
        vm.startPrank(user2);
        voting.vote(proposalId, true);
        
        vm.expectRevert("You have already voted on this proposal");
        voting.vote(proposalId, false);
        vm.stopPrank();
    }
    
    function testHasVoted() public {
        vm.prank(user1);
        uint256 proposalId = voting.createProposal("Test Proposal", "Description", 1 days);
        
        // Initially hasn't voted
        assertFalse(voting.hasVoted(proposalId, user2));
        
        // Vote
        vm.prank(user2);
        voting.vote(proposalId, true);
        
        // Now has voted
        assertTrue(voting.hasVoted(proposalId, user2));
    }
    
    function testIsProposalActive() public {
        vm.prank(user1);
        uint256 proposalId = voting.createProposal("Test Proposal", "Description", 1 days);
        
        assertTrue(voting.isProposalActive(proposalId));
        
        // Fast forward beyond voting period
        vm.warp(block.timestamp + 1 days + 1);
        assertFalse(voting.isProposalActive(proposalId));
    }
    
    function testGetProposalResults() public {
        vm.prank(user1);
        uint256 proposalId = voting.createProposal("Test Proposal", "Description", 1 days);
        
        // Cast some votes
        vm.prank(user1);
        voting.vote(proposalId, true);
        vm.prank(user2);
        voting.vote(proposalId, true);
        vm.prank(user3);
        voting.vote(proposalId, false);
        
        (uint256 yesVotes, uint256 noVotes, uint256 totalVotes, bool passed) = 
            voting.getProposalResults(proposalId);
        
        assertEq(yesVotes, 2);
        assertEq(noVotes, 1);
        assertEq(totalVotes, 3);
        assertTrue(passed);
    }
    
    function testExecuteProposal() public {
        vm.prank(user1);
        uint256 proposalId = voting.createProposal("Test Proposal", "Description", 1 days);
        
        // Cast votes (majority yes)
        vm.prank(user1);
        voting.vote(proposalId, true);
        vm.prank(user2);
        voting.vote(proposalId, true);
        vm.prank(user3);
        voting.vote(proposalId, false);
        
        // Fast forward beyond voting period
        vm.warp(block.timestamp + 1 days + 1);
        
        // Execute proposal (only owner can execute)
        voting.executeProposal(proposalId);
        
        (,,,,,,,, bool executed,) = voting.getProposal(proposalId);
        assertTrue(executed);
    }
    
    function testExecuteProposalFailsIfNotPassed() public {
        vm.prank(user1);
        uint256 proposalId = voting.createProposal("Test Proposal", "Description", 1 days);
        
        // Cast votes (majority no)
        vm.prank(user1);
        voting.vote(proposalId, false);
        vm.prank(user2);
        voting.vote(proposalId, false);
        vm.prank(user3);
        voting.vote(proposalId, true);
        
        // Fast forward beyond voting period
        vm.warp(block.timestamp + 1 days + 1);
        
        vm.expectRevert("Proposal did not pass");
        voting.executeProposal(proposalId);
    }
    
    function testGetActiveProposals() public {
        // Create multiple proposals
        vm.prank(user1);
        voting.createProposal("Proposal 1", "Description 1", 1 days);
        
        vm.prank(user2);
        voting.createProposal("Proposal 2", "Description 2", 2 days);
        
        vm.prank(user3);
        voting.createProposal("Proposal 3", "Description 3", 1 hours);
        
        uint256[] memory activeProposals = voting.getActiveProposals();
        assertEq(activeProposals.length, 3);
        
        // Fast forward to make one proposal expire
        vm.warp(block.timestamp + 2 hours);
        
        activeProposals = voting.getActiveProposals();
        assertEq(activeProposals.length, 2);
    }
    
    function testGetAllProposals() public {
        // Create multiple proposals
        vm.prank(user1);
        voting.createProposal("Proposal 1", "Description 1", 1 days);
        
        vm.prank(user2);
        voting.createProposal("Proposal 2", "Description 2", 2 days);
        
        vm.prank(user3);
        voting.createProposal("Proposal 3", "Description 3", 1 hours);
        
        uint256[] memory allProposals = voting.getAllProposals();
        assertEq(allProposals.length, 3);
        
        // Even after some expire, we still get all proposals
        vm.warp(block.timestamp + 2 hours);
        
        allProposals = voting.getAllProposals();
        assertEq(allProposals.length, 3);
    }
    
    function testGetStats() public {
        // Initially no proposals
        (uint256 total, uint256 active, uint256 executed) = voting.getStats();
        assertEq(total, 0);
        assertEq(active, 0);
        assertEq(executed, 0);
        
        // Create proposals
        vm.prank(user1);
        uint256 proposalId1 = voting.createProposal("Proposal 1", "Description 1", 1 days);
        
        vm.prank(user2);
        voting.createProposal("Proposal 2", "Description 2", 2 days);
        
        vm.prank(user3);
        voting.createProposal("Proposal 3", "Description 3", 1 hours);
        
        (total, active, executed) = voting.getStats();
        assertEq(total, 3);
        assertEq(active, 3);
        assertEq(executed, 0);
        
        // Execute one proposal
        vm.prank(user1);
        voting.vote(proposalId1, true);
        
        vm.warp(block.timestamp + 1 days + 1);
        voting.executeProposal(proposalId1);
        
        (total, active, executed) = voting.getStats();
        assertEq(total, 3);
        assertEq(active, 1); // Only one still active
        assertEq(executed, 1);
    }
    
    function testMultipleUsersCanCreateAndVote() public {
        // Multiple users create proposals
        vm.prank(user1);
        uint256 proposal1 = voting.createProposal("User1 Proposal", "Description", 1 days);
        
        vm.prank(user2);
        uint256 proposal2 = voting.createProposal("User2 Proposal", "Description", 1 days);
        
        vm.prank(user3);
        uint256 proposal3 = voting.createProposal("User3 Proposal", "Description", 1 days);
        
        // All users vote on all proposals
        vm.prank(user1);
        voting.vote(proposal2, true); // User1 votes on User2's proposal
        
        vm.prank(user2);
        voting.vote(proposal1, false); // User2 votes on User1's proposal
        
        vm.prank(user3);
        voting.vote(proposal1, true); // User3 votes on User1's proposal
        
        vm.prank(user4);
        voting.vote(proposal3, true); // User4 votes on User3's proposal
        
        // Check results
        (uint256 yes1, uint256 no1,,) = voting.getProposalResults(proposal1);
        assertEq(yes1, 1); // User3 voted yes
        assertEq(no1, 1);  // User2 voted no
        
        (uint256 yes2, uint256 no2,,) = voting.getProposalResults(proposal2);
        assertEq(yes2, 1); // User1 voted yes
        assertEq(no2, 0);
        
        (uint256 yes3, uint256 no3,,) = voting.getProposalResults(proposal3);
        assertEq(yes3, 1); // User4 voted yes
        assertEq(no3, 0);
    }
}