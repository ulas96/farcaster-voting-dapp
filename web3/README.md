# Farcaster Voting Dapp - Smart Contracts

This directory contains the smart contracts for the Farcaster Voting Dapp, built with Foundry.

## Overview

The main contract:

1. **BasicVoting.sol** - Simple voting contract where anyone can create proposals and vote (no dependencies)

## Features

### BasicVoting Contract
- ✅ Create proposals with title, description, and duration (anyone can create)
- ✅ Vote on proposals (Yes/No voting, anyone can vote)
- ✅ Proposal execution after voting period ends (owner only)
- ✅ Query active proposals and results
- ✅ No external dependencies or verification required
- ✅ Simple ownership model with transfer capability

## Setup

1. **Install Foundry** (if not already installed):
   ```bash
   curl -L https://foundry.paradigm.xyz | bash
   foundryup
   ```

2. **No dependencies needed** - BasicVoting contract is self-contained!

3. **Set up environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your private key and RPC URLs
   ```

## Usage

### Build
```bash
forge build
```

### Test
```bash
forge test
forge test -vvv  # Verbose output
forge test --gas-report  # Include gas usage
```

### Deploy to Base Sepolia (Testnet)
```bash
# Deploy BasicVoting
forge script script/DeployBasicVoting.s.sol:DeployBasicVoting \
  --rpc-url $BASE_SEPOLIA_RPC_URL \
  --private-key $PRIVATE_KEY \
  --broadcast \
  --verify
```

### Deploy to Base Mainnet
```bash
# Deploy BasicVoting
forge script script/DeployBasicVoting.s.sol:DeployBasicVoting \
  --rpc-url $BASE_RPC_URL \
  --private-key $PRIVATE_KEY \
  --broadcast \
  --verify
```

### Interact with Contracts

#### Create a proposal:
```bash
cast send <VOTING_CONTRACT_ADDRESS> \
  "createProposal(string,string,uint256)" \
  "Proposal Title" \
  "Proposal Description" \
  86400 \
  --rpc-url $BASE_SEPOLIA_RPC_URL \
  --private-key $PRIVATE_KEY
```

#### Vote on a proposal:
```bash
cast send <VOTING_CONTRACT_ADDRESS> \
  "vote(uint256,bool)" \
  1 \
  true \
  --rpc-url $BASE_SEPOLIA_RPC_URL \
  --private-key $PRIVATE_KEY
```

#### Get proposal details:
```bash
cast call <VOTING_CONTRACT_ADDRESS> \
  "getProposal(uint256)" \
  1 \
  --rpc-url $BASE_SEPOLIA_RPC_URL
```

## Contract Architecture

### FarcasterVoting
- **Owner**: Can verify users and execute proposals
- **Verified Users**: Can create proposals and vote
- **Proposals**: Include title, description, voting period, and results
- **Votes**: Tracked per user per proposal with timestamp

### Access Control
- `onlyOwner`: Contract deployment and user verification
- `onlyVerifiedFarcasterUser`: Proposal creation and voting
- `nonReentrant`: Protection against reentrancy attacks

### Events
- `ProposalCreated`: When a new proposal is created
- `VoteCast`: When a vote is cast
- `ProposalExecuted`: When a proposal is executed
- `FarcasterUserVerified`: When a user is verified

## Integration with Frontend

Update the contract address in your frontend:

```typescript
// In farcaster-voting-dapp/app/components/DemoComponents.tsx
const VOTING_CONTRACT_ADDRESS = "0x..." // Your deployed contract address
```

## Security Considerations

1. **User Verification**: Only verified Farcaster users can participate
2. **Voting Period**: Enforced start and end times for proposals
3. **Double Voting**: Prevented through tracking mechanisms
4. **Reentrancy**: Protected with OpenZeppelin's ReentrancyGuard
5. **Access Control**: Proper role-based permissions

## Gas Optimization

The contracts are optimized for gas efficiency:
- Packed structs where possible
- Efficient storage patterns
- Minimal external calls

## Testing

Run the comprehensive test suite:
```bash
forge test --gas-report
```

Tests cover:
- Deployment and initialization
- User verification (single and batch)
- Proposal creation and validation
- Voting mechanics and restrictions
- Proposal execution
- Edge cases and error conditions

## License

MIT License