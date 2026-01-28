import React from "react"


const hoc = <T extends object>(Component: React.ComponentType<T>) => {
    const someFunc = () => {
        console.log("someFunc")
    }
    return (props: Omit<T, "someFunc" | "children">) => {
        return <Component {...(props as T)} someFunc={someFunc} ></Component>
    }

}
export default hoc;
