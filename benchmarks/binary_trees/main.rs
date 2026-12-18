enum Node {
    Leaf,
    Branch(Box<Node>, Box<Node>),
}

fn make_tree(depth: i32) -> Box<Node> {
    if depth == 0 {
        Box::new(Node::Leaf)
    } else {
        Box::new(Node::Branch(make_tree(depth - 1), make_tree(depth - 1)))
    }
}

fn check_tree(n: &Node) -> i64 {
    match n {
        Node::Leaf => 1,
        Node::Branch(l, r) => 1 + check_tree(l) + check_tree(r),
    }
}

fn main() {
    let min_depth = 4;
    let max_depth = 17;
    let stretch_depth = max_depth + 1;
    let mut sum: i64 = check_tree(&make_tree(stretch_depth));
    let long_lived = make_tree(max_depth);
    let mut d = min_depth;
    while d <= max_depth {
        let iters = 1 << (max_depth - d + min_depth);
        let mut chk: i64 = 0;
        for _ in 0..iters {
            chk += check_tree(&make_tree(d));
        }
        sum += chk;
        d += 2;
    }
    sum += check_tree(&long_lived);
    println!("{}", sum);
}
