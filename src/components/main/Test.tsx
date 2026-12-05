import { createClient } from "@/src/utils/supabase/client";
import { Suspense } from "react";

export default async function Posts() {
  const supabase=await createClient();
  const {data:posts,error}=await supabase.from('test').select('*');
  console.log("a:",posts)
  console.log("error",error)
  if(error){
    return <p>{error.message}</p>
  }

  return (
    <Suspense fallback={<div>Loading instruments...</div>}>
        <ul>
      {posts.map((post)=>(
        <li key={post.id}>{post.name}</li>
      ))}
    </ul>
    </Suspense>
  
  )
}