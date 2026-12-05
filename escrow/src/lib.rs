use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

declare_id!("11111111111111111111111111111111");

const OPEN: u8 = 0;
const ACTIVE: u8 = 1;
const RESOLVED: u8 = 2;
const CANCELLED: u8 = 3;

#[program]
pub mod beacon_duel {
    use super::*;

    pub fn create_duel(
        ctx: Context<CreateDuel>,
        id: u64,
        stake: u64,
        creator_yes: bool,
        join_deadline: i64,
        resolution_deadline: i64,
        resolver: Pubkey,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(stake > 0, DuelError::BadStake);
        require!(join_deadline > now, DuelError::BadDeadline);
        require!(resolution_deadline > join_deadline, DuelError::BadDeadline);
        require!(resolver != ctx.accounts.creator.key(), DuelError::ResolverNotNeutral);

        let d = &mut ctx.accounts.duel;
        d.creator = ctx.accounts.creator.key();
        d.opponent = Pubkey::default();
        d.resolver = resolver;
        d.id = id;
        d.stake = stake;
        d.creator_yes = creator_yes;
        d.join_deadline = join_deadline;
        d.resolution_deadline = resolution_deadline;
        d.status = OPEN;
        d.outcome_yes = false;
        d.paid = false;
        d.creator_claimed = false;
        d.opponent_claimed = false;
        d.bump = ctx.bumps.duel;

        transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.creator.to_account_info(),
                    to: ctx.accounts.duel.to_account_info(),
                },
            ),
            stake,
        )?;
        Ok(())
    }

    pub fn join_duel(ctx: Context<JoinDuel>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let joiner = ctx.accounts.joiner.key();
        let d = &mut ctx.accounts.duel;
        require!(d.status == OPEN, DuelError::NotOpen);
        require!(now <= d.join_deadline, DuelError::JoinClosed);
        require!(joiner != d.creator, DuelError::CreatorCannotJoin);
        require!(joiner != d.resolver, DuelError::ResolverCannotJoin);
        d.opponent = joiner;
        d.status = ACTIVE;
        let stake = d.stake;

        transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.joiner.to_account_info(),
                    to: ctx.accounts.duel.to_account_info(),
                },
            ),
            stake,
        )?;
        Ok(())
    }

    pub fn cancel_duel(ctx: Context<CancelDuel>) -> Result<()> {
        let d = &mut ctx.accounts.duel;
        require!(ctx.accounts.creator.key() == d.creator, DuelError::Unauthorized);
        require!(d.status == OPEN, DuelError::NotOpen);
        d.status = CANCELLED;
        Ok(())
    }

    pub fn resolve_duel(ctx: Context<ResolveDuel>, outcome_yes: bool) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let d = &mut ctx.accounts.duel;
        require!(ctx.accounts.resolver.key() == d.resolver, DuelError::Unauthorized);
        require!(d.status == ACTIVE, DuelError::NotActive);
        require!(now <= d.resolution_deadline, DuelError::ResolutionExpired);
        d.outcome_yes = outcome_yes;
        d.status = RESOLVED;
        Ok(())
    }

    pub fn claim_winnings(ctx: Context<ClaimWinnings>) -> Result<()> {
        let winner = ctx.accounts.winner.key();
        let duel_info = ctx.accounts.duel.to_account_info();
        let winner_info = ctx.accounts.winner.to_account_info();
        let d = &mut ctx.accounts.duel;
        require!(d.status == RESOLVED, DuelError::NotResolved);
        require!(!d.paid, DuelError::AlreadyClaimed);
        let creator_wins = d.creator_yes == d.outcome_yes;
        let expected = if creator_wins { d.creator } else { d.opponent };
        require!(winner == expected, DuelError::NotWinner);
        d.paid = true;
        let pot = d.stake.checked_mul(2).ok_or(DuelError::Math)?;
        pay(&duel_info, &winner_info, pot)
    }

    pub fn claim_refund(ctx: Context<ClaimRefund>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let duel_info = ctx.accounts.duel.to_account_info();
        let owner_info = ctx.accounts.owner.to_account_info();
        let owner = ctx.accounts.owner.key();
        let d = &mut ctx.accounts.duel;

        let is_creator = owner == d.creator;
        let is_opponent = d.opponent != Pubkey::default() && owner == d.opponent;
        require!(is_creator || is_opponent, DuelError::NotParticipant);

        let eligible = match d.status {
            OPEN => is_creator && now > d.join_deadline,
            CANCELLED => is_creator,
            ACTIVE => now > d.resolution_deadline,
            _ => false,
        };
        require!(eligible, DuelError::RefundNotAvailable);

        if is_creator {
            require!(!d.creator_claimed, DuelError::AlreadyClaimed);
            d.creator_claimed = true;
        } else {
            require!(!d.opponent_claimed, DuelError::AlreadyClaimed);
            d.opponent_claimed = true;
        }
        let stake = d.stake;
        pay(&duel_info, &owner_info, stake)
    }
}

fn pay<'a>(from: &AccountInfo<'a>, to: &AccountInfo<'a>, amount: u64) -> Result<()> {
    let f = from.lamports().checked_sub(amount).ok_or(DuelError::Math)?;
    let t = to.lamports().checked_add(amount).ok_or(DuelError::Math)?;
    **from.try_borrow_mut_lamports()? = f;
    **to.try_borrow_mut_lamports()? = t;
    Ok(())
}

#[account]
#[derive(InitSpace)]
pub struct Duel {
    pub creator: Pubkey,
    pub opponent: Pubkey,
    pub resolver: Pubkey,
    pub id: u64,
    pub stake: u64,
    pub creator_yes: bool,
    pub join_deadline: i64,
    pub resolution_deadline: i64,
    pub status: u8,
    pub outcome_yes: bool,
    pub paid: bool,
    pub creator_claimed: bool,
    pub opponent_claimed: bool,
    pub bump: u8,
}

#[derive(Accounts)]
#[instruction(id: u64)]
pub struct CreateDuel<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(
        init,
        payer = creator,
        space = 8 + Duel::INIT_SPACE,
        seeds = [b"duel", creator.key().as_ref(), &id.to_le_bytes()],
        bump
    )]
    pub duel: Account<'info, Duel>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct JoinDuel<'info> {
    #[account(mut)]
    pub joiner: Signer<'info>,
    #[account(mut, seeds = [b"duel", duel.creator.as_ref(), &duel.id.to_le_bytes()], bump = duel.bump)]
    pub duel: Account<'info, Duel>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CancelDuel<'info> {
    pub creator: Signer<'info>,
    #[account(mut, seeds = [b"duel", duel.creator.as_ref(), &duel.id.to_le_bytes()], bump = duel.bump)]
    pub duel: Account<'info, Duel>,
}

#[derive(Accounts)]
pub struct ResolveDuel<'info> {
    pub resolver: Signer<'info>,
    #[account(mut, seeds = [b"duel", duel.creator.as_ref(), &duel.id.to_le_bytes()], bump = duel.bump)]
    pub duel: Account<'info, Duel>,
}

#[derive(Accounts)]
pub struct ClaimWinnings<'info> {
    #[account(mut)]
    pub winner: Signer<'info>,
    #[account(mut, seeds = [b"duel", duel.creator.as_ref(), &duel.id.to_le_bytes()], bump = duel.bump)]
    pub duel: Account<'info, Duel>,
}

#[derive(Accounts)]
pub struct ClaimRefund<'info> {
    pub caller: Signer<'info>,
    /// CHECK: must equal creator or opponent, verified in the instruction
    #[account(mut)]
    pub owner: UncheckedAccount<'info>,
    #[account(mut, seeds = [b"duel", duel.creator.as_ref(), &duel.id.to_le_bytes()], bump = duel.bump)]
    pub duel: Account<'info, Duel>,
}

#[error_code]
pub enum DuelError {
    #[msg("Stake must be greater than zero")] BadStake,
    #[msg("Invalid deadlines")] BadDeadline,
    #[msg("Resolver must be neutral")] ResolverNotNeutral,
    #[msg("Duel is not open")] NotOpen,
    #[msg("Joining is closed")] JoinClosed,
    #[msg("Creator cannot join own duel")] CreatorCannotJoin,
    #[msg("Resolver cannot join")] ResolverCannotJoin,
    #[msg("Not authorized")] Unauthorized,
    #[msg("Duel is not active")] NotActive,
    #[msg("Resolution deadline passed")] ResolutionExpired,
    #[msg("Duel is not resolved")] NotResolved,
    #[msg("Not the winner")] NotWinner,
    #[msg("Already claimed")] AlreadyClaimed,
    #[msg("Not a participant")] NotParticipant,
    #[msg("Refund is not available")] RefundNotAvailable,
    #[msg("Math overflow")] Math,
}
