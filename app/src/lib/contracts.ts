import GradPadFactoryArtifact from '../../abis/GradPadFactory.json'
import GradPadTokenArtifact from '../../abis/GradPadToken.json'
import MockUSDArtifact from '../../abis/MockUSDC.json'

export { ADDRESSES } from './addresses'

export const ABIS = {
  GradPadFactory: GradPadFactoryArtifact.abi,
  GradPadToken:   GradPadTokenArtifact.abi,
  MockUSDC:       MockUSDArtifact.abi,
} as const
