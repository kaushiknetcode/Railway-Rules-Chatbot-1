import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    // Get current user
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({
        error: 'Authentication required'
      }, { status: 401 })
    }

    // Get user's daily usage
    const { data, error } = await supabase
      .from('user_daily_limits')
      .select('daily_limit, questions_used_today, last_reset_date')
      .eq('user_id', user.id)
      .single()

    if (error) {
      // If user doesn't exist in daily limits, create them
      if (error.code === 'PGRST116') {
        const { data: newUser, error: insertError } = await supabase
          .from('user_daily_limits')
          .insert({
            user_id: user.id,
            daily_limit: 20,
            questions_used_today: 0,
            is_admin: false
          })
          .select()
          .single()

        if (insertError) {
          console.error('Error creating user limits:', insertError)
          return NextResponse.json({
            error: 'Failed to initialize user limits'
          }, { status: 500 })
        }

        return NextResponse.json({
          questions_used: 0,
          daily_limit: 20,
          remaining: 20,
          last_reset: new Date().toISOString().split('T')[0]
        })
      }

      console.error('Error fetching user usage:', error)
      return NextResponse.json({
        error: 'Failed to fetch usage data'
      }, { status: 500 })
    }

    // Check if we need to reset daily count
    const today = new Date().toISOString().split('T')[0]
    const lastReset = data.last_reset_date

    let questionsUsed = data.questions_used_today
    if (lastReset !== today) {
      // Reset daily count
      const { error: resetError } = await supabase
        .from('user_daily_limits')
        .update({
          questions_used_today: 0,
          last_reset_date: today
        })
        .eq('user_id', user.id)

      if (resetError) {
        console.error('Error resetting daily count:', resetError)
      } else {
        questionsUsed = 0
      }
    }

    return NextResponse.json({
      questions_used: questionsUsed,
      daily_limit: data.daily_limit,
      remaining: Math.max(0, data.daily_limit - questionsUsed),
      last_reset: today
    })

  } catch (error) {
    console.error('User usage API error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Internal server error'
    }, { status: 500 })
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}
