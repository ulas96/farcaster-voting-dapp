// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/BasicVoting.sol";

contract DeployBasicVoting is Script {
    function run() external {
        // Handle private key with or without 0x prefix
        string memory privateKeyStr = vm.envString("PRIVATE_KEY");
        uint256 deployerPrivateKey;
        
        if (bytes(privateKeyStr).length == 66) {
            // Has 0x prefix
            deployerPrivateKey = vm.parseUint(privateKeyStr);
        } else {
            // No 0x prefix, add it
            deployerPrivateKey = vm.parseUint(string(abi.encodePacked("0x", privateKeyStr)));
        }
        
        vm.startBroadcast(deployerPrivateKey);
        
        // Deploy the BasicVoting contract
        BasicVoting voting = new BasicVoting();
        
        console.log("BasicVoting deployed to:", address(voting));
        
        vm.stopBroadcast();
        
        // Log deployment information
        console.log("=== Deployment Summary ===");
        console.log("Network Chain ID: %s", block.chainid);
        console.log("BasicVoting Address: %s", address(voting));
        console.log("Owner: %s", voting.owner());
        console.log("Initial Proposal Count: %s", voting.getProposalCount());
        console.log("==========================");
        
        // Example of how to interact with the deployed contract
        console.log("\n=== Example Usage ===");
        console.log("Create Proposal:");
        console.log('cast send %s "createProposal(string,string,uint256)" "My Proposal" "Description" 86400 --rpc-url $RPC_URL --private-key $PRIVATE_KEY', address(voting));
        console.log("\nVote on Proposal:");
        console.log('cast send %s "vote(uint256,bool)" 1 true --rpc-url $RPC_URL --private-key $PRIVATE_KEY', address(voting));
        console.log("\nGet Proposal:");
        console.log('cast call %s "getProposal(uint256)" 1 --rpc-url $RPC_URL', address(voting));
        console.log("====================");
    }
}