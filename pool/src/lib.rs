use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

declare_id!("11111111111111111111111111111111");

const OPEN: u8 = 0;
const RESOLVED: u8 = 1;

#[program]
pub mod beacon_pool {
    use super::*;

    pub fn create_market(
        ctx: Context<CreateMarket>,
        id: u64,
        stake: u64,
        min_players: u16,
        max_players: u16,
        creator_yes: bool,
        join_deadline: i64,
        resolution_deadline: i64,
        resolver: Pubkey,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let creator = ctx.accounts.creator.key();
        let market_key = ctx.accounts.market.key();
        require!(stake > 0, PoolError::BadStake);
        require!(min_players >= 2, PoolError::BadLimits);
        require!(max_players == 0 || max_players >= min_players, PoolError::BadLimits);
        require!(join_deadline > now, PoolError::BadDeadline);
        require!(resolution_deadline > join_deadline, PoolError::BadDeadline);
        require!(resolver != creator, PoolError::ResolverNotNeutral);

        let m = &mut ctx.accounts.market;
        m.creator = creator;
        m.resolver = resolver;
        m.id = id;
        m.stake = stake;
        m.min_players = min_players;
        m.max_players = max_players;
        m.join_deadline = join_deadline;
        m.resolution_deadline = resolution_deadline;
        m.status = OPEN;
        m.outcome_yes = false;
        m.yes_count = if creator_yes { 1 } else { 0 };
        m.no_count = if creator_yes { 0 } else { 1 };
        m.bump = ctx.bumps.market;

        let p = &mut ctx.accounts.participant;
        p.market = market_key;
        p.user = creator;
        p.yes = creator_yes;
        p.claimed = false;
        p.bump = ctx.bumps.participant;

        transfer(
            CpiContext::new(
                ctx.accounts.system_program.key(),
                Transfer {
                    from: ctx.accounts.creator.to_account_info(),
                    to: ctx.accounts.market.to_account_info(),
                },
            ),
            stake,
        )?;
        Ok(())
    }

    pub fn join_market(ctx: Context<JoinMarket>, yes: bool) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let user = ctx.accounts.user.key();
        let market_key = ctx.accounts.market.key();
        let m = &mut ctx.accounts.market;
        require!(m.status == OPEN, PoolError::NotOpen);
        require!(now <= m.join_deadline, PoolError::JoinClosed);
        require!(user != m.resolver, PoolError::ResolverCannotJoin);
        let total = (m.yes_count as u32) + (m.no_count as u32);
        require!(m.max_players == 0 || total < m.max_players as u32, PoolError::PoolFull);
        if yes {
            m.yes_count = m.yes_count.checked_add(1).ok_or(PoolError::Math)?;
        } else {
            m.no_count = m.no_count.checked_add(1).ok_or(PoolError::Math)?;
        }
        let stake = m.stake;

        let p = &mut ctx.accounts.participant;
        p.market = market_key;
        p.user = user;
        p.yes = yes;
        p.claimed = false;
        p.bump = ctx.bumps.participant;

        transfer(
            CpiContext::new(
                ctx.accounts.system_program.key(),
                Transfer {
                    from: ctx.accounts.user.to_account_info(),
                    to: ctx.accounts.market.to_account_info(),
                },
            ),
            stake,
        )?;
        Ok(())
    }

    pub fn resolve_market(ctx: Context<ResolveMarket>, outcome_yes: bool) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let m = &mut ctx.accounts.market;
        require!(ctx.accounts.resolver.key() == m.resolver, PoolError::Unauthorized);
        require!(m.status == OPEN, PoolError::NotOpen);
        require!(now > m.join_deadline, PoolError::JoinStillOpen);
        require!(now <= m.resolution_deadline, PoolError::ResolutionExpired);
        require!(is_valid(m), PoolError::NotValid);
        m.outcome_yes = outcome_yes;
        m.status = RESOLVED;
        Ok(())
    }

    pub fn claim_winnings(ctx: Context<ClaimWinnings>) -> Result<()> {
        let market_info = ctx.accounts.market.to_account_info();
        let user_info = ctx.accounts.user.to_account_info();
        let m = &ctx.accounts.market;
        require!(m.status == RESOLVED, PoolError::NotResolved);
        let p = &mut ctx.accounts.participant;
        require!(!p.claimed, PoolError::AlreadyClaimed);
        require!(p.yes == m.outcome_yes, PoolError::NotWinner);
        let winners = (if m.outcome_yes { m.yes_count } else { m.no_count }) as u64;
        let total = (m.yes_count as u64) + (m.no_count as u64);
        let pool = m.stake.checked_mul(total).ok_or(PoolError::Math)?;
        let payout = pool.checked_div(winners).ok_or(PoolError::Math)?;
        p.claimed = true;
        pay(&market_info, &user_info, payout)
    }

    pub fn claim_refund(ctx: Context<ClaimRefund>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let market_info = ctx.accounts.market.to_account_info();
        let user_info = ctx.accounts.user.to_account_info();
        let m = &ctx.accounts.market;
        require!(m.status == OPEN, PoolError::NotOpen);
        let eligible = (now > m.join_deadline && !is_valid(m)) || now > m.resolution_deadline;
        require!(eligible, PoolError::RefundNotAvailable);
        let p = &mut ctx.accounts.participant;
        require!(!p.claimed, PoolError::AlreadyClaimed);
        p.claimed = true;
        pay(&market_info, &user_info, m.stake)
    }
}

fn is_valid(m: &Market) -> bool {
    let total = (m.yes_count as u32) + (m.no_count as u32);
    total >= m.min_players as u32 && m.yes_count > 0 && m.no_count > 0
}

fn pay<'a>(from: &AccountInfo<'a>, to: &AccountInfo<'a>, amount: u64) -> Result<()> {
    let f = from.lamports().checked_sub(amount).ok_or(PoolError::Math)?;
    let t = to.lamports().checked_add(amount).ok_or(PoolError::Math)?;
    **from.try_borrow_mut_lamports()? = f;
    **to.try_borrow_mut_lamports()? = t;
    Ok(())
}

#[account]
#[derive(InitSpace)]
pub struct Market {
    pub creator: Pubkey,
    pub resolver: Pubkey,
    pub id: u64,
    pub stake: u64,
    pub min_players: u16,
    pub max_players: u16,
    pub join_deadline: i64,
    pub resolution_deadline: i64,
    pub status: u8,
    pub outcome_yes: bool,
    pub yes_count: u16,
    pub no_count: u16,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Participant {
    pub market: Pubkey,
    pub user: Pubkey,
    pub yes: bool,
    pub claimed: bool,
    pub bump: u8,
}

#[derive(Accounts)]
#[instruction(id: u64)]
pub struct CreateMarket<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(init, payer = creator, space = 8 + Market::INIT_SPACE, seeds = [b"market", creator.key().as_ref(), &id.to_le_bytes()], bump)]
    pub market: Account<'info, Market>,
    #[account(init, payer = creator, space = 8 + Participant::INIT_SPACE, seeds = [b"part", market.key().as_ref(), creator.key().as_ref()], bump)]
    pub participant: Account<'info, Participant>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct JoinMarket<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut, seeds = [b"market", market.creator.as_ref(), &market.id.to_le_bytes()], bump = market.bump)]
    pub market: Account<'info, Market>,
    #[account(init, payer = user, space = 8 + Participant::INIT_SPACE, seeds = [b"part", market.key().as_ref(), user.key().as_ref()], bump)]
    pub participant: Account<'info, Participant>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ResolveMarket<'info> {
    pub resolver: Signer<'info>,
    #[account(mut, seeds = [b"market", market.creator.as_ref(), &market.id.to_le_bytes()], bump = market.bump)]
    pub market: Account<'info, Market>,
}

#[derive(Accounts)]
pub struct ClaimWinnings<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut, seeds = [b"market", market.creator.as_ref(), &market.id.to_le_bytes()], bump = market.bump)]
    pub market: Account<'info, Market>,
    #[account(mut, seeds = [b"part", market.key().as_ref(), user.key().as_ref()], bump = participant.bump)]
    pub participant: Account<'info, Participant>,
}

#[derive(Accounts)]
pub struct ClaimRefund<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut, seeds = [b"market", market.creator.as_ref(), &market.id.to_le_bytes()], bump = market.bump)]
    pub market: Account<'info, Market>,
    #[account(mut, seeds = [b"part", market.key().as_ref(), user.key().as_ref()], bump = participant.bump)]
    pub participant: Account<'info, Participant>,
}

#[error_code]
pub enum PoolError {
    #[msg("Stake must be greater than zero")] BadStake,
    #[msg("Invalid participant limits")] BadLimits,
    #[msg("Invalid deadlines")] BadDeadline,
    #[msg("Resolver must not be the creator")] ResolverNotNeutral,
    #[msg("Market is not open")] NotOpen,
    #[msg("Joining is closed")] JoinClosed,
    #[msg("Resolver cannot join")] ResolverCannotJoin,
    #[msg("The pool is full")] PoolFull,
    #[msg("Not authorized")] Unauthorized,
    #[msg("Joining is still open")] JoinStillOpen,
    #[msg("Result window has passed")] ResolutionExpired,
    #[msg("Market is not valid to resolve")] NotValid,
    #[msg("Market is not resolved")] NotResolved,
    #[msg("Not a winner")] NotWinner,
    #[msg("Already claimed")] AlreadyClaimed,
    #[msg("Refund is not available")] RefundNotAvailable,
    #[msg("Math overflow")] Math,
}
